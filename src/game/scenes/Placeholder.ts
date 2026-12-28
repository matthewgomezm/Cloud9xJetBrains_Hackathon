import * as Phaser from 'phaser'
import { watchIdle } from '../idle'
import { makeText } from '../theme'

/** Stands in for a game that is not built yet. */
export class Placeholder extends Phaser.Scene {
  private title: string

  constructor(key: string, title: string) {
    super(key)
    this.title = title
  }

  create() {
    watchIdle(this)
    makeText(this, 640, 320, this.title, 64)
    makeText(this, 640, 420, 'Coming soon. Press Escape to go back.', 28)
  }
}
