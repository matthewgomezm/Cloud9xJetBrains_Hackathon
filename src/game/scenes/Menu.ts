import * as Phaser from 'phaser'
import { loadScores, topToday } from '../../core/scores'
import type { GameId } from '../../core/types'
import { GAMES } from '../games'
import { ICONS } from '../icons'
import { watchIdle } from '../idle'
import { drawLogo } from '../logo'
import { prefersReducedMotion } from '../motion'
import { addMuteButton } from '../muteButton'
import { Sky } from '../sky'
import { addStaffShortcuts } from '../staff'
import { store } from '../store'
import { makeText } from '../theme'
import { makeTile } from '../tile'

export class Menu extends Phaser.Scene {
  private sky!: Sky

  constructor() {
    super('Menu')
  }

  create() {
    addStaffShortcuts(this)
    // An unattended menu goes back to the title, whose launch draws people in.
    watchIdle(this, 'Title')

    this.sky = new Sky(this)
    this.sky.speed = prefersReducedMotion() ? 0 : 0.03
    drawLogo(this, 640, 100, 84)
    makeText(this, 640, 185, 'Pick a challenge', 28)
    this.addTile(400, 'lightning')
    this.addTile(880, 'drones')
    addMuteButton(this)
  }

  update(_time: number, delta: number) {
    this.sky.update(delta)
  }

  private addTile(x: number, id: GameId) {
    const { title, about, scene } = GAMES[id]
    makeTile(this, x, 390, ICONS[id](this), { title, about, score: scoreLine(id) }, () => this.scene.start(scene))
  }
}

function scoreLine(id: GameId): string {
  const [best] = topToday(loadScores(store), id, new Date(), 1)
  return best ? `Today's best: ${best.initials} ${GAMES[id].format(best.score)}` : "Set today's first score"
}
