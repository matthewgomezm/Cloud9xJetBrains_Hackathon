import * as Phaser from 'phaser'
import { AimRun } from '../../core/aim'
import { pickDifferent } from '../../core/bolt'
import { FLIGHT_KINDS, type Flight, makeFlight } from '../../core/flight'
import type { GameResult } from '../../core/types'
import { DRONE_REACH, drawDrone } from '../icons'
import { abandonWhenHidden, watchIdle } from '../idle'
import { prefersReducedMotion } from '../motion'
import { Sky } from '../sky'
import { makeSparkTexture } from '../sparks'
import { THEME, makeArcadeText, makeText } from '../theme'

const GAME_MS = 30_000
/** Extra room around each drone that still counts as a hit. */
const FORGIVENESS = 8
const DUSK = [0x1a1540, 0x54306f, 0xc8604f]
const TEXT_DEPTH = 10

type Drone = {
  body: Phaser.GameObjects.Container
  flight: Flight
  scale: number
  ageMs: number
  lifeMs: number
  /** When it appeared, on the same clock as click times. */
  shownAt: number
}

export class Drones extends Phaser.Scene {
  private run!: AimRun
  private phase!: 'intro' | 'playing' | 'over'
  private sky!: Sky
  private drones: Drone[] = []
  /** Drones flying off: too late to hit, but clicking one isn't a miss either. */
  private leaving: Drone[] = []
  private playedMs = 0
  private nextDroneAt = 0
  private lastKind = -1
  private sparks!: Phaser.GameObjects.Particles.ParticleEmitter
  private timeText!: Phaser.GameObjects.Text
  private scoreText!: Phaser.GameObjects.Text
  private streakText!: Phaser.GameObjects.Text
  private scoreLabel!: Phaser.GameObjects.Text
  private streakLabel!: Phaser.GameObjects.Text
  private message!: Phaser.GameObjects.Text
  private detail!: Phaser.GameObjects.Text

  constructor() {
    super('Drones')
  }

  // Phaser reuses this object for every game, so everything is reset here.
  create() {
    watchIdle(this)
    abandonWhenHidden(this)
    this.run = new AimRun()
    this.phase = 'intro'
    this.drones = []
    this.leaving = []
    this.playedMs = 0
    this.nextDroneAt = 0
    this.lastKind = -1

    this.sky = new Sky(this, DUSK)
    this.sky.speed = prefersReducedMotion() ? 0 : 0.03
    this.sparks = this.add
      .particles(0, 0, makeSparkTexture(this), {
        emitting: false,
        speed: { min: 120, max: 480 },
        gravityY: 500,
        scale: { start: 1, end: 0 },
        lifespan: { min: 250, max: 650 },
        tint: [0xffffff, 0xffe066, 0xff7b1c, 0x8799bd],
      })
      .setDepth(6)

    this.scoreLabel = makeText(this, 180, 28, '', 22).setDepth(TEXT_DEPTH)
    this.scoreText = makeArcadeText(this, 180, 62, '', 30).setDepth(TEXT_DEPTH)
    this.timeText = makeArcadeText(this, 640, 50, '', 44).setDepth(TEXT_DEPTH)
    this.streakLabel = makeText(this, 1100, 28, '', 22, THEME.accent).setDepth(TEXT_DEPTH)
    this.streakText = makeArcadeText(this, 1100, 62, '', 30, THEME.accent).setDepth(TEXT_DEPTH)
    this.message = makeText(this, 640, 300, 'Click the drones before they fly away', 44).setDepth(TEXT_DEPTH)
    this.detail = makeText(this, 640, 365, 'Click anywhere to begin', 28, THEME.accent).setDepth(TEXT_DEPTH)

    // Wait a moment before listening, so a double click on the menu doesn't skip the instructions.
    this.time.delayedCall(400, () => {
      this.input.on(Phaser.Input.Events.POINTER_DOWN, this.onClick, this)
      // Clicks on the empty bars beside the game count too: they start it, and can miss.
      this.input.on(Phaser.Input.Events.POINTER_DOWN_OUTSIDE, this.onClick, this)
    })
  }

  update(_time: number, delta: number) {
    this.sky.update(delta)
    if (this.phase !== 'playing') return

    this.playedMs += delta
    if (this.playedMs >= GAME_MS) return this.finish()

    this.timeText.setText(`${Math.ceil((GAME_MS - this.playedMs) / 1000)}`)
    this.moveDrones(delta)

    // One drone at a time for the first 10 seconds, then two, then three.
    const allowed = 1 + Math.floor(this.playedMs / 10_000)
    if (this.drones.length < allowed && this.playedMs >= this.nextDroneAt) this.addDrone()
  }

  private onClick(pointer: Phaser.Input.Pointer) {
    if (this.phase === 'intro') return this.begin()
    if (this.phase !== 'playing') return

    const target = droneAt(this.drones, pointer.x, pointer.y)
    if (target) this.shootDown(target, pointer.event.timeStamp)
    else if (!droneAt(this.leaving, pointer.x, pointer.y)) this.missAt(pointer.x, pointer.y)
    this.showScore()
  }

  private begin() {
    this.phase = 'playing'
    this.message.setText('')
    this.detail.setText('')
    this.nextDroneAt = 500
    this.showScore()
  }

  private showScore() {
    const { score, streak, multiplier } = this.run
    this.scoreLabel.setText('Score')
    this.scoreText.setText(`${score}`)
    this.streakLabel.setText(streak > 1 ? 'Streak' : '')
    this.streakText.setText(streak > 1 ? `${streak} x${multiplier}` : '')
  }

  private addDrone() {
    this.lastKind = pickDifferent(FLIGHT_KINDS.length, this.lastKind)
    const flight = makeFlight(this.lastKind, this.drones.map(({ body }) => ({ x: body.x, y: body.y })))
    const { x, y } = flight(0)
    const radius = this.run.targetRadius
    const scale = radius / 66
    const body = drawDrone(this).setPosition(x, y).setScale(scale * 0.4).setDepth(4)
    this.tweens.add({ targets: body, scale, duration: 120, ease: 'Back.easeOut' })

    this.drones.push({ body, flight, scale, ageMs: 0, lifeMs: this.run.targetLifeMs, shownAt: performance.now() })
    this.nextDroneAt = this.playedMs + Phaser.Math.Between(200, 600)
  }

  private moveDrones(delta: number) {
    for (const drone of [...this.drones]) {
      drone.ageMs += delta
      if (drone.ageMs >= drone.lifeMs) {
        this.letEscape(drone)
        continue
      }
      const { x, y } = drone.flight(drone.ageMs / drone.lifeMs)
      // Lean into the turn, as a real drone does.
      const lean = Phaser.Math.Clamp((x - drone.body.x) * 3, -18, 18)
      drone.body.setAngle(Phaser.Math.Linear(drone.body.angle, lean, 0.2)).setPosition(x, y)
    }
  }

  private shootDown(drone: Drone, clickedAt: number) {
    const points = this.run.hit(clickedAt - drone.shownAt)
    const { x, y } = drone.body
    this.sparks.explode(26, x, y)
    this.floatUp(makeArcadeText(this, x, y - 30, `+${points}`, 24, THEME.accent))
    this.remove(drone)
    drone.body.destroy()
  }

  private missAt(x: number, y: number) {
    this.run.miss()
    this.floatUp(makeText(this, x, y, 'Miss', 28))
  }

  private letEscape(drone: Drone) {
    this.run.expire()
    this.showScore()
    this.remove(drone)
    this.leaving.push(drone)
    this.tweens.killTweensOf(drone.body)
    this.tweens.add({
      targets: drone.body,
      y: drone.body.y - 260,
      alpha: 0,
      duration: 350,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        this.leaving = this.leaving.filter((other) => other !== drone)
        drone.body.destroy()
      },
    })
  }

  private remove(drone: Drone) {
    this.drones = this.drones.filter((other) => other !== drone)
  }

  /** Lets a short message drift up and fade away. */
  private floatUp(text: Phaser.GameObjects.Text) {
    text.setDepth(TEXT_DEPTH)
    this.tweens.add({ targets: text, y: text.y - 50, alpha: 0, duration: 600, onComplete: () => text.destroy() })
  }

  private finish() {
    this.phase = 'over'
    this.timeText.setText('0')
    this.message.setText("Time's up!")
    // Wait a moment, so a last frantic click doesn't press a button on the results screen.
    this.time.delayedCall(1200, () => {
      const { score, hits, accuracy, bestStreak, avgMs } = this.run
      const result: GameResult = {
        game: 'drones',
        score,
        headline: `${score} points`,
        lines: [
          `Hits: ${hits}    Accuracy: ${Math.round(accuracy * 100)}%`,
          `Best streak: ${bestStreak}    Average time per hit: ${avgMs} ms`,
        ],
      }
      this.scene.start('Results', result)
    })
  }
}

/** The nearest drone whose drawing the click landed on, if any. */
function droneAt(drones: Drone[], x: number, y: number): Drone | undefined {
  const { side, up, down } = DRONE_REACH
  const distanceTo = ({ body }: Drone) => Phaser.Math.Distance.Between(x, y, body.x, body.y)
  return drones
    .filter(({ body, scale }) => {
      const beside = Math.abs(x - body.x) <= side * scale + FORGIVENESS
      const below = y - body.y
      return beside && below >= -up * scale - FORGIVENESS && below <= down * scale + FORGIVENESS
    })
    .sort((a, b) => distanceTo(a) - distanceTo(b))[0]
}
