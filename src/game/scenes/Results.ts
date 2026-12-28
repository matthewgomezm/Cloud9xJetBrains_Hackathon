import * as Phaser from 'phaser'
import type { GameResult } from '../../core/types'
import { GAMES } from '../games'
import { watchIdle } from '../idle'
import { THEME, makeButton, makeText } from '../theme'

export class Results extends Phaser.Scene {
  constructor() {
    super('Results')
  }

  create(result: GameResult) {
    watchIdle(this)
    const game = GAMES[result.game]
    makeText(this, 640, 120, game.title, 36)
    makeText(this, 640, 220, result.headline, 72, THEME.accent)
    result.lines.forEach((line, i) => makeText(this, 640, 320 + i * 45, line, 28))
    makeButton(this, 300, 560, 'Save score', () => this.scene.start('Initials', result), 300, 100)
    makeButton(this, 640, 560, 'Play again', () => this.scene.start(game.scene), 300, 100)
    makeButton(this, 980, 560, 'Menu', () => this.scene.start('Menu'), 300, 100)
  }
}
