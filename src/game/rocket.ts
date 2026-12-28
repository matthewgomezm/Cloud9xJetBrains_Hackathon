import * as Phaser from 'phaser'
import { makePuffTexture } from './sparks'

const SCALE = 1.2
/** How far below the rocket's middle its engine and the tips of its fins are. */
const ENGINE_Y = 95 * SCALE
export const FIN_Y = 112 * SCALE

/** A rocket drawn in code, with a flame and smoke that follow it. */
export class Rocket {
  readonly body: Phaser.GameObjects.Graphics
  private flame: Phaser.GameObjects.Particles.ParticleEmitter
  private smoke: Phaser.GameObjects.Particles.ParticleEmitter
  /** Smoke that rolls out sideways when the flame hits the pad. */
  private padSmoke: Phaser.GameObjects.Particles.ParticleEmitter

  constructor(scene: Phaser.Scene, x: number, y: number) {
    const puff = makePuffTexture(scene)
    this.padSmoke = scene.add.particles(x, y + FIN_Y, puff, {
      emitting: false,
      angle: () => (Math.random() < 0.5 ? Phaser.Math.Between(178, 200) : Phaser.Math.Between(-20, 2)),
      speed: { min: 120, max: 460 },
      gravityY: 60,
      lifespan: { min: 900, max: 1800 },
      frequency: 14,
      quantity: 2,
      scale: { start: 0.8, end: 3.2 },
      alpha: { start: 0.45, end: 0 },
      tint: 0xc3cde6,
    })

    // Drawn back to front: smoke, then flame, then the rocket.
    this.smoke = scene.add.particles(0, 0, puff, {
      emitting: false,
      angle: { min: 60, max: 120 },
      speed: { min: 60, max: 200 },
      gravityY: 250,
      lifespan: { min: 900, max: 1600 },
      frequency: 22,
      scale: { start: 0.5, end: 2.4 },
      alpha: { start: 0.35, end: 0 },
      tint: 0xa9b8d8,
    })
    this.flame = scene.add.particles(0, 0, puff, {
      emitting: false,
      angle: { min: 82, max: 98 },
      speed: { min: 300, max: 620 },
      lifespan: { min: 200, max: 420 },
      frequency: 8,
      scale: { start: 0.95, end: 0.15 },
      color: [0xfff3b0, 0xffc233, 0xff7b1c, 0xc92a1e],
    })
    this.body = drawRocket(scene).setPosition(x, y).setScale(SCALE)
    // The launch pad is at depth 2, so it hides the flame that would show through it.
    this.smoke.setDepth(1)
    this.flame.setDepth(1)
    this.padSmoke.setDepth(3)
    this.body.setDepth(3)
    this.smoke.startFollow(this.body, 0, ENGINE_Y + 15)
    this.flame.startFollow(this.body, 0, ENGINE_Y)
  }

  ignite() {
    this.flame.start()
    this.padSmoke.start()
  }

  /** Off the pad: the smoke now trails behind instead of rolling out sideways. */
  liftOff() {
    this.padSmoke.stop()
    this.smoke.start()
  }

  /** Cuts the engine. The smoke already in the air drifts away by itself. */
  stop() {
    this.flame.stop()
    this.smoke.stop()
    this.padSmoke.stop()
    this.body.setVisible(false)
  }
}

function drawRocket(scene: Phaser.Scene) {
  const pen = scene.add.graphics()
  // Fins first, so the body covers where they join.
  pen.fillStyle(0xe63946)
  pen.fillPoints(toVectors([[-30, 25], [-78, 112], [-28, 88]]), true)
  pen.fillPoints(toVectors([[30, 25], [78, 112], [28, 88]]), true)
  pen.fillStyle(0x3b4a6b).fillRect(-24, 84, 48, 16)

  pen.fillLinearGradient(-44, 0, 44, 0, [0xffffff, 0xdfe7f5, 0x8799bd]).fillPoints(hullOutline(1), true)
  pen.fillLinearGradient(-30, 0, 30, 0, [0xff6b76, 0xe63946, 0x9d1f2b]).fillPoints(hullOutline(0.3), true)

  pen.fillStyle(0x3b4a6b).fillCircle(0, -10, 21)
  pen.fillStyle(0x4cc9f0).fillCircle(0, -10, 15)
  pen.fillStyle(0xffffff, 0.7).fillCircle(-5, -15, 4)
  pen.fillStyle(0xe63946).fillRect(-4, 40, 8, 58)
  return pen
}

/** The rounded hull from its tip down to `length` (1 is all of it): down the right side, up the left. */
function hullOutline(length: number) {
  const right = Array.from({ length: 25 }, (_, i) => {
    const t = (i / 24) * length
    return [44 * Math.sqrt(Math.sin(Math.PI * 0.75 * t)), -115 + 205 * t]
  })
  const left = right.map(([x, y]) => [-x, y]).reverse()
  return toVectors([...right, ...left])
}

function toVectors(points: number[][]) {
  return points.map(([x, y]) => new Phaser.Math.Vector2(x, y))
}
