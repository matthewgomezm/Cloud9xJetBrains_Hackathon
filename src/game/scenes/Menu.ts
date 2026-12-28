import * as Phaser from 'phaser'
import { loadScores, topToday } from '../../core/scores'
import type { GameId } from '../../core/types'
import { GAMES } from '../games'
import { watchIdle } from '../idle'
import { addStaffShortcuts } from '../staff'
import { store } from '../store'
import { THEME, makeButton, makeText } from '../theme'

export class Menu extends Phaser.Scene {
  constructor() {
    super('Menu')
  }

  create() {
    addStaffShortcuts(this)
    // An unattended menu goes back to the title, whose launch draws people in.
    watchIdle(this, 'Title')
    makeText(this, 640, 140, 'SKY ARCADE', 80, THEME.accent)
    makeText(this, 640, 230, 'Pick a challenge', 28)
    this.addTile(400, 'lightning')
    this.addTile(880, 'drones')
  }

  private addTile(x: number, id: GameId) {
    const { title, scene, format } = GAMES[id]
    const [best] = topToday(loadScores(store), id, new Date(), 1)
    makeButton(this, x, 420, title, () => this.scene.start(scene))
    makeText(this, x, 480, best ? `Today's best: ${best.initials} ${format(best.score)}` : 'No scores yet today', 22)
  }
}
