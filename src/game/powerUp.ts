import * as Phaser from 'phaser'
import { makeArcadeText } from './theme'

const BAR_WIDTH = 300

/** A power-up that runs for a few seconds, with its name and a shrinking bar on screen. */
export class PowerUp {
  private scene: Phaser.Scene
  private lengthMs: number
  private leftMs = 0
  private name: Phaser.GameObjects.Text
  private bar: Phaser.GameObjects.Rectangle

  constructor(scene: Phaser.Scene, y: number, name: string, color: number, lengthMs: number) {
    this.scene = scene
    this.lengthMs = lengthMs
    // Behind the drones, which can fly this high.
    this.name = makeArcadeText(scene, 640, y, name, 22, Phaser.Display.Color.IntegerToColor(color).rgba).setDepth(3)
    this.bar = scene.add.rectangle(640, y + 22, BAR_WIDTH, 8, color).setDepth(3)
    this.stop()
  }

  get active(): boolean {
    return this.leftMs > 0
  }

  start() {
    this.leftMs = this.lengthMs
    this.name.setVisible(true).setScale(1.6)
    this.bar.setVisible(true).setScale(1, 1)
    this.scene.tweens.add({ targets: this.name, scale: 1, duration: 300, ease: 'Back.easeOut' })
  }

  /** Counts down. Call it every frame. */
  update(delta: number) {
    if (!this.active) return
    this.leftMs -= delta
    if (this.active) this.bar.setScale(this.leftMs / this.lengthMs, 1)
    else this.stop()
  }

  stop() {
    this.leftMs = 0
    this.name.setVisible(false)
    this.bar.setVisible(false)
  }
}
