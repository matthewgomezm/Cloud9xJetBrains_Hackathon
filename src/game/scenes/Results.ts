import * as Phaser from 'phaser'
import { loadScores, placeToday } from '../../core/scores'
import type { GameResult } from '../../core/types'
import { GAMES } from '../games'
import { watchIdle } from '../idle'
import { prefersReducedMotion } from '../motion'
import { addMuteKey } from '../muteButton'
import { Sky } from '../sky'
import { play } from '../sounds'
import { store } from '../store'
import { THEME, makeArcadeText, makeText } from '../theme'
import { UI_DEPTH, drawPanel, makeButton } from '../ui'

export class Results extends Phaser.Scene {
  private sky!: Sky

  constructor() {
    super('Results')
  }

  create(result: GameResult) {
    watchIdle(this)
    addMuteKey(this)
    const { title, scene, scoreName, format, skyColors } = GAMES[result.game]
    this.sky = new Sky(this, skyColors)
    this.sky.speed = prefersReducedMotion() ? 0 : 0.03

    drawPanel(this, 640, 280, 1080, 480)
    makeText(this, 640, 85, title, 40).setFontStyle('bold').setDepth(UI_DEPTH)
    makeText(this, 640, 140, scoreName, 24, '#c3d3f5').setDepth(UI_DEPTH)
    const total = makeArcadeText(this, 640, 212, format(result.score), 68, THEME.accent).setDepth(UI_DEPTH)
    if (!prefersReducedMotion()) this.countUp(total, result.score, format)

    this.showStats(result.stats)

    const place = placeToday(loadScores(store), result.game, result.score, new Date())
    if (place <= 10 && result.score > 0) {
      makeText(this, 640, 470, `That's number ${place} today! Save it to claim your spot.`, 28, THEME.accent).setDepth(UI_DEPTH)
    }

    makeButton(this, 300, 620, 'Save score', () => this.scene.start('Initials', result), true)
    makeButton(this, 640, 620, 'Play again', () => this.scene.start(scene))
    makeButton(this, 980, 620, 'Menu', () => this.scene.start('Menu'))
  }

  update(_time: number, delta: number) {
    this.sky.update(delta)
  }

  /** Runs the score up from 0, like an arcade machine. */
  private countUp(text: Phaser.GameObjects.Text, score: number, format: (score: number) => string) {
    play('score')
    this.tweens.addCounter({
      from: 0,
      to: score,
      duration: 900,
      ease: 'Cubic.easeOut',
      onUpdate: (tween) => text.setText(format(Math.round(tween.getValue() ?? score))),
      onComplete: () => text.setText(format(score)),
    })
  }

  /** Spreads the smaller numbers evenly across the card. */
  private showStats(stats: GameResult['stats']) {
    const gap = 1000 / stats.length
    stats.forEach(({ label, value, best }, i) => {
      const x = 140 + gap * (i + 0.5)
      makeText(this, x, 325, label, 22, '#c3d3f5').setDepth(UI_DEPTH)
      makeArcadeText(this, x, 370, value, 28, best ? THEME.accent : THEME.text).setDepth(UI_DEPTH)
    })
  }
}
