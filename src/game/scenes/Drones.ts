import * as Phaser from 'phaser'
import { AimRun, DRONE_KINDS, type DroneKind, DroneSchedule, SURGE_MS, SWARM_MS } from '../../core/aim'
import { pickDifferent } from '../../core/bolt'
import { FLIGHT_KINDS, type Flight, makeFlight } from '../../core/flight'
import type { GameResult } from '../../core/types'
import { DRONE_REACH, drawDrone } from '../icons'
import { abandonWhenHidden, watchIdle } from '../idle'
import { prefersReducedMotion } from '../motion'
import { addMuteKey } from '../muteButton'
import { PowerUp } from '../powerUp'
import { DUSK, Sky } from '../sky'
import { play } from '../sounds'
import { makeSparkTexture } from '../sparks'
import { THEME, makeArcadeText, makeText } from '../theme'

const GAME_MS = 30_000
/** Extra room around each drone that still counts as a hit. */
const FORGIVENESS = 8
const TEXT_DEPTH = 10
/** Never more drones than this at once, or they would cover each other. */
const MOST_DRONES = 7
/** The least time between two flashes. At most 3 a second is the usual safety advice. */
const FLASH_GAP_MS = 400

/** The flash for hitting each special drone. */
const FLASH_COLORS = { racer: 0xffb3a1, electric: 0xc9f8ff, swarm: 0xd9ffc4 }

type Drone = {
  kind: DroneKind
  /** Whether a power-up brought it. Missing one of these doesn't end the streak. */
  bonus: boolean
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
  /** Drones flying off or just zapped: too late to hit, but clicking one isn't a miss either. */
  private leaving: Drone[] = []
  private playedMs = 0
  private nextDroneAt = 0
  private lastFlight = -1
  private schedule!: DroneSchedule
  /** Each hit sends lightning into every other drone. */
  private surge!: PowerUp
  /** Drones arrive much faster, and are worth double. */
  private swarm!: PowerUp
  private flash!: Phaser.GameObjects.Rectangle
  private lastFlashAt = 0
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
    addMuteKey(this)
    this.run = new AimRun()
    this.phase = 'intro'
    this.drones = []
    this.leaving = []
    this.playedMs = 0
    this.nextDroneAt = 0
    this.lastFlight = -1
    this.schedule = new DroneSchedule()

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
    this.surge = new PowerUp(this, 104, 'STORM SURGE', 0x7df3ff, SURGE_MS)
    this.swarm = new PowerUp(this, 150, 'SWARM x2', 0xc8f78e, SWARM_MS)
    // Over the drones, but under the score.
    this.flash = this.add.rectangle(640, 360, 1280, 720, 0xffffff).setDepth(7).setAlpha(0)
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

    this.showTime()
    this.moveDrones(delta)
    this.surge.update(delta)
    this.swarm.update(delta)

    // One drone at a time for the first 10 seconds, then two, then three. Power-ups add more.
    const extra = (this.surge.active ? 2 : 0) + (this.swarm.active ? 4 : 0)
    const allowed = Math.min(MOST_DRONES, 1 + Math.floor(this.playedMs / 10_000) + extra)
    if (this.drones.length < allowed && this.playedMs >= this.nextDroneAt) this.addDrone()
  }

  private showTime() {
    const seconds = `${Math.ceil((GAME_MS - this.playedMs) / 1000)}`
    if (seconds === this.timeText.text) return
    this.timeText.setText(seconds)
    if (Number(seconds) <= 5) play('tick')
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
    play('press')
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
    const kind = this.schedule.next(this.playedMs)
    this.lastFlight = pickDifferent(FLIGHT_KINDS.length, this.lastFlight)
    const flight = makeFlight(this.lastFlight, this.drones.map(({ body }) => ({ x: body.x, y: body.y })))
    const { x, y } = flight(0)
    const radius = this.run.targetRadius
    const scale = radius / 66
    const body = drawDrone(this, kind).setPosition(x, y).setScale(scale * 0.4).setDepth(4)
    this.tweens.add({ targets: body, scale, duration: 120, ease: 'Back.easeOut' })

    const lifeMs = this.run.targetLifeMs * DRONE_KINDS[kind].life
    const bonus = this.surge.active || this.swarm.active
    this.drones.push({ kind, bonus, body, flight, scale, ageMs: 0, lifeMs, shownAt: performance.now() })
    this.nextDroneAt = this.playedMs + (bonus ? 150 : Phaser.Math.Between(200, 600))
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
    const points = this.run.hit(clickedAt - drone.shownAt, this.worthOf(drone))
    this.blowUp(drone, points)
    if (drone.kind === 'racer') play('racer')
    else play('hit', this.run.streak - 1)
    if (drone.kind !== 'normal') this.flashScreen(FLASH_COLORS[drone.kind])
    if (this.surge.active) this.zapOthers(drone)
    this.startPowerUp(drone.kind)
  }

  /** Everything is worth double during a swarm. Without that, more drones wouldn't mean more points for someone already clicking as fast as they can. */
  private worthOf(drone: Drone): number {
    return DRONE_KINDS[drone.kind].worth * (this.swarm.active ? 2 : 1)
  }

  private startPowerUp(kind: DroneKind) {
    if (kind === 'electric' || kind === 'swarm') play('powerUp')
    if (kind === 'electric') this.surge.start()
    if (kind === 'swarm') this.swarm.start()
  }

  /** Storm Surge: lightning jumps from the drone that was hit to every other one. */
  private zapOthers(from: Drone) {
    if (this.drones.length > 0) play('zap')
    for (const drone of [...this.drones]) {
      this.drawZap(from.body, drone.body)
      this.blowUp(drone, this.run.zap(this.worthOf(drone)))
      // The player may already be clicking this one, so forgive clicks here for a moment.
      this.leaving.push(drone)
      this.time.delayedCall(350, () => (this.leaving = this.leaving.filter((other) => other !== drone)))
      this.startPowerUp(drone.kind)
    }
  }

  private blowUp(drone: Drone, points: number) {
    const { x, y } = drone.body
    this.sparks.explode(26, x, y)
    this.floatUp(makeArcadeText(this, x, y - 30, `+${points}`, drone.kind === 'normal' ? 24 : 32, THEME.accent))
    this.remove(drone)
    drone.body.destroy()
  }

  private drawZap(from: { x: number; y: number }, to: { x: number; y: number }) {
    const points = Array.from({ length: 9 }, (_, i) => {
      const wobble = i === 0 || i === 8 ? 0 : 16
      return new Phaser.Math.Vector2(
        Phaser.Math.Linear(from.x, to.x, i / 8) + Phaser.Math.Between(-wobble, wobble),
        Phaser.Math.Linear(from.y, to.y, i / 8) + Phaser.Math.Between(-wobble, wobble),
      )
    })
    const zap = this.add.graphics().setDepth(5)
    zap.lineStyle(16, 0x7df3ff, 0.3).strokePoints(points)
    zap.lineStyle(5, 0xe6fdff).strokePoints(points)
    this.tweens.add({ targets: zap, alpha: 0, duration: 300, onComplete: () => zap.destroy() })
  }

  /** A quick flash over the whole screen, for hitting a special drone. */
  private flashScreen(color: number) {
    if (this.time.now - this.lastFlashAt < FLASH_GAP_MS) return
    this.lastFlashAt = this.time.now
    this.tweens.killTweensOf(this.flash)
    this.flash.setFillStyle(color).setAlpha(0.45)
    this.tweens.add({ targets: this.flash, alpha: 0, duration: 220 })
  }

  private missAt(x: number, y: number) {
    this.run.miss()
    play('miss')
    this.floatUp(makeText(this, x, y, 'Miss', 28))
  }

  private letEscape(drone: Drone) {
    if (!drone.bonus) {
      this.run.expire()
      play('escape')
    }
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
    play('timeUp')
    this.surge.stop()
    this.swarm.stop()
    // Wait a moment, so a last frantic click doesn't press a button on the results screen.
    this.time.delayedCall(1200, () => {
      const { score, hits, accuracy, bestStreak, avgMs } = this.run
      const result: GameResult = {
        game: 'drones',
        score,
        stats: [
          { label: 'Hits', value: `${hits}` },
          { label: 'Accuracy', value: `${Math.round(accuracy * 100)}%` },
          { label: 'Best streak', value: `${bestStreak}` },
          { label: 'Time per hit', value: `${avgMs} ms` },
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
