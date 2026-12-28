import * as Phaser from 'phaser'
import { loadScores, topToday } from '../../core/scores'
import type { GameId } from '../../core/types'
import { GAMES } from '../games'
import { watchIdle } from '../idle'
import { store } from '../store'
import { THEME, makeButton, makeText } from '../theme'

/** Today's top 10, with the score that was just saved picked out in color. */
export class TopScores extends Phaser.Scene {
  constructor() {
    super('TopScores')
  }

  create({ game, id }: { game: GameId; id: string }) {
    watchIdle(this)
    const { title, scene, format } = GAMES[game]
    const everyone = topToday(loadScores(store), game, new Date(), Infinity)
    const place = everyone.findIndex((s) => s.id === id) + 1

    makeText(this, 640, 60, `${title}: today's top 10`, 40)
    everyone.slice(0, 10).forEach((s, i) => {
      const y = 130 + i * 38
      const color = s.id === id ? THEME.accent : THEME.text
      makeText(this, 460, y, `${i + 1}`, 28, color)
      makeText(this, 600, y, s.initials, 28, color)
      makeText(this, 800, y, format(s.score), 28, color)
    })
    if (place > 0) makeText(this, 640, 540, `You're number ${place} today`, 32, THEME.accent)

    makeButton(this, 470, 668, 'Play again', () => this.scene.start(scene), 300, 90)
    makeButton(this, 810, 668, 'Menu', () => this.scene.start('Menu'), 300, 90)
  }
}
