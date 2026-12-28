import * as Phaser from 'phaser'
import { type Point, distanceToBolt, makeBolt, pickDifferent } from '../core/bolt'
import { drawCloud } from './clouds'
import { THEME } from './theme'

const CLOUDS = [
  { x: 190, y: 170, scale: 0.8 },
  { x: 480, y: 130, scale: 1 },
  { x: 800, y: 175, scale: 0.9 },
  { x: 1090, y: 135, scale: 0.85 },
]
const BOLT_COLORS = [0xffe066, 0x9be7ff, 0xd9b8ff]
/** How close a click must be to count, so players don't have to hit a line a few pixels wide. */
const HIT_DISTANCE = 30
const DEPTH = { bolt: 1, cloud: 2, ground: 3, rain: 4, sparks: 5, flash: 6 }

/** The weather behind Lightning Strike: clouds, rain, and a different bolt every time. */
export class Storm {
  private scene: Phaser.Scene
  private clouds: Phaser.GameObjects.Container[]
  private bolt: Phaser.GameObjects.Graphics
  private flash: Phaser.GameObjects.Rectangle
  private sparks: Phaser.GameObjects.Particles.ParticleEmitter
  private cloudIndex = -1
  private boltLines: Point[][] = []
  private reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  constructor(scene: Phaser.Scene) {
    this.scene = scene
    scene.cameras.main.setBackgroundColor(THEME.sky)
    makeTextures(scene)

    this.clouds = CLOUDS.map(({ x, y, scale }) => drawCloud(scene, x, y, scale).setDepth(DEPTH.cloud))
    this.bolt = scene.add.graphics().setDepth(DEPTH.bolt).setVisible(false)
    drawHills(scene)

    if (!this.reduceMotion) makeRain(scene)

    this.sparks = scene.add
      .particles(0, 0, 'spark', {
        emitting: false,
        speed: { min: 120, max: 420 },
        angle: { min: 0, max: 360 },
        gravityY: 700,
        scale: { start: 1, end: 0 },
        lifespan: { min: 300, max: 700 },
      })
      .setDepth(DEPTH.sparks)

    this.flash = scene.add.rectangle(640, 360, 1280, 720, 0xffffff).setDepth(DEPTH.flash).setAlpha(0)
  }

  /** Picks the next cloud and draws its bolt while hidden, so `strike` has almost nothing to do. */
  prepare() {
    this.cloudIndex = pickDifferent(this.clouds.length, this.cloudIndex)
    const color = Phaser.Utils.Array.GetRandom(BOLT_COLORS)
    // Points are relative to the cloud, which keeps drifting until the strike.
    const from = { x: 0, y: this.clouds[this.cloudIndex].y + 40 }
    // 640 is the lowest point of the ground; the hills hide any extra length.
    const to = { x: Phaser.Math.Between(-130, 130), y: 640 }
    this.boltLines = makeBolt(from, to)

    this.scene.tweens.killTweensOf(this.bolt)
    this.bolt.clear().setVisible(false).setAlpha(1)
    this.boltLines.forEach((line, i) => {
      const width = i === 0 ? 7 : 3
      const points = line.map((p) => new Phaser.Math.Vector2(p.x, p.y))
      // A wide faint line under a thin bright one looks like a glow.
      this.bolt.lineStyle(width * 4, color, 0.25).strokePoints(points)
      this.bolt.lineStyle(width, color, 1).strokePoints(points)
    })
  }

  strike() {
    this.bolt.setX(this.clouds[this.cloudIndex].x).setVisible(true)
    this.scene.cameras.main.setBackgroundColor(THEME.skyLit)
    // Every strike lights the whole sky equally, so no bolt is easier to notice than another.
    this.flash.setAlpha(0.45)
    this.scene.tweens.add({ targets: this.flash, alpha: 0, duration: 220 })
  }

  isOnBolt(x: number, y: number): boolean {
    return distanceToBolt({ x: x - this.bolt.x, y }, this.boltLines) <= HIT_DISTANCE
  }

  /** Celebrates a hit where the player clicked. */
  burst(x: number, y: number) {
    this.sparks.explode(40, x, y)
    if (!this.reduceMotion) this.scene.cameras.main.shake(180, 0.006)
  }

  calm() {
    this.scene.cameras.main.setBackgroundColor(THEME.sky)
    this.scene.tweens.add({ targets: this.bolt, alpha: 0, duration: 350 })
  }
}

/** Small white shapes made in code, so there are no image files to load. */
function makeTextures(scene: Phaser.Scene) {
  if (scene.textures.exists('raindrop')) return
  const pen = scene.make.graphics({}, false)
  pen.fillStyle(0xffffff).fillRect(0, 0, 2, 18).generateTexture('raindrop', 2, 18)
  pen.clear().fillStyle(0xffffff).fillCircle(5, 5, 5).generateTexture('spark', 10, 10)
  pen.destroy()
}

function makeRain(scene: Phaser.Scene) {
  scene.add
    .particles(0, -30, 'raindrop', {
      x: { min: 0, max: 1400 },
      speedX: -130,
      speedY: 900,
      rotate: 8,
      alpha: 0.35,
      lifespan: 900,
      frequency: 16,
      quantity: 2,
      advance: 1000,
    })
    .setDepth(DEPTH.rain)
}

function drawHills(scene: Phaser.Scene) {
  const hills = scene.add.graphics().setDepth(DEPTH.ground)
  hills.fillStyle(THEME.ground).fillEllipse(250, 720, 900, 260).fillEllipse(1000, 730, 1000, 270)
  hills.fillRect(0, 640, 1280, 80)
}
