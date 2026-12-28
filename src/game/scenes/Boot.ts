import arcadeFont from '@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff2?url'
import * as Phaser from 'phaser'
import { NUMBER_FONT } from '../theme'

/** Runs once, before anything is shown, to load files every screen needs. */
export class Boot extends Phaser.Scene {
  constructor() {
    super('Boot')
  }

  preload() {
    this.load.font(NUMBER_FONT, arcadeFont, 'woff2')
  }

  create() {
    this.scene.start('Title')
  }
}
