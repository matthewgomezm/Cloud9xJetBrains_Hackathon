import * as Phaser from 'phaser'
import { drawCloud } from './clouds'

/** Sky colors, from the top of the screen to the bottom. */
export const NIGHT = [0x050a1c, 0x0b1630, 0x2a3f7a]
export const DUSK = [0x1a1540, 0x54306f, 0xc8604f]

type Star = { dot: Phaser.GameObjects.Rectangle; depth: number }

/** The starry sky behind the title, menu and Storm Drones. The scene must call `update` every frame. */
export class Sky {
  /** How fast the stars rush past: 0 is still, 1 is climbing. Tweens can change it. */
  speed = 0
  /** A bank of clouds along the bottom of the screen. */
  readonly clouds: Phaser.GameObjects.Container
  /** The near-black of outer space, hidden until something fades it in. */
  readonly deepSpace: Phaser.GameObjects.Graphics
  private stars: Star[]

  constructor(scene: Phaser.Scene, colors = NIGHT) {
    scene.add
      .graphics()
      .fillLinearGradient(0, 0, 0, 720, colors)
      .fillRect(-20, -20, 1320, 760)
    this.deepSpace = scene.add
      .graphics()
      .fillLinearGradient(0, 0, 0, 720, [0x020308, 0x07051a, 0x120a2e])
      .fillRect(-20, -20, 1320, 760)
      .setAlpha(0)

    this.stars = Array.from({ length: 110 }, () => {
      const depth = Phaser.Math.FloatBetween(0.15, 1)
      const dot = scene.add
        .rectangle(Phaser.Math.Between(0, 1280), Phaser.Math.Between(-20, 740), 3 * depth + 1, 3 * depth + 1, 0xffffff)
        .setAlpha(0.25 + depth * 0.6)
      return { dot, depth }
    })

    const bank = [40, 330, 640, 950, 1240].map((x, i) => drawCloud(scene, x, 690 + (i % 2) * 25, 1.15))
    this.clouds = scene.add.container(0, 0, bank).setDepth(5)
  }

  /** Nearer stars fall faster, which makes it look like we are climbing. */
  update(delta: number) {
    for (const { dot, depth } of this.stars) {
      dot.y += this.speed * depth * 900 * (delta / 1000)
      dot.scaleY = 1 + this.speed * depth * 14
      if (dot.y > 740) dot.setPosition(Phaser.Math.Between(0, 1280), -20)
    }
  }
}
