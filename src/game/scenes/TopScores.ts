import * as Phaser from 'phaser'
import { type Score, loadScores, topToday } from '../../core/scores'
import type { GameId } from '../../core/types'
import { GAMES } from '../games'
import { watchIdle } from '../idle'
import { prefersReducedMotion } from '../motion'
import { addMuteKey } from '../muteButton'
import { Sky } from '../sky'
import { play } from '../sounds'
import { makeSparkTexture } from '../sparks'
import { store } from '../store'
import { THEME, makeArcadeText, makeText } from '../theme'
import { UI_DEPTH, drawPanel, makeButton } from '../ui'

/** Gold, silver and bronze for the first three places. */
const MEDALS = ['#ffe066', '#dfe7f5', '#f0a36b']

/** Today's top 10, with the score that was just saved picked out. */
export class TopScores extends Phaser.Scene {
  private sky!: Sky

  constructor() {
    super('TopScores')
  }

  create({ game, id }: { game: GameId; id: string }) {
    watchIdle(this)
    addMuteKey(this)
    const { title, scene, skyColors } = GAMES[game]
    const still = prefersReducedMotion()
    this.sky = new Sky(this, skyColors)
    this.sky.speed = still ? 0 : 0.03

    const everyone = topToday(loadScores(store), game, new Date(), Infinity)
    const place = everyone.findIndex((s) => s.id === id) + 1

    drawPanel(this, 640, 308, 760, 580)
    makeText(this, 640, 55, `${title}: today's top 10`, 36).setFontStyle('bold').setDepth(UI_DEPTH)
    for (let i = 0; i < 10; i++) {
      const row = this.makeRow(game, i, everyone[i], place === i + 1)
      if (!still) {
        row.setAlpha(0)
        this.tweens.add({ targets: row, alpha: 1, x: { from: 600, to: 640 }, duration: 250, delay: i * 50, ease: 'Cubic.easeOut' })
      }
    }
    if (place > 0) {
      const words = place === 1 ? "You're number 1 today!" : `You're number ${place} today`
      makeText(this, 640, 566, words, 32, THEME.accent).setFontStyle('bold').setDepth(UI_DEPTH)
    }
    play(place === 1 ? 'fanfare' : 'save')
    if (place === 1 && !still) this.throwConfetti()

    makeButton(this, 470, 668, 'Play again', () => this.scene.start(scene), true)
    makeButton(this, 810, 668, 'Menu', () => this.scene.start('Menu'))
  }

  update(_time: number, delta: number) {
    this.sky.update(delta)
  }

  /** One line of the list. Places nobody has taken yet show dashes. */
  private makeRow(game: GameId, index: number, score: Score | undefined, mine: boolean) {
    const color = mine ? '#1a1540' : (MEDALS[index] ?? THEME.text)
    const parts: Phaser.GameObjects.GameObject[] = [
      makeArcadeText(this, -290, 0, `${index + 1}`, 24, color),
      makeArcadeText(this, -110, 0, score?.initials ?? '---', 24, color),
      makeArcadeText(this, 200, 0, score ? GAMES[game].format(score.score) : '---', 24, color),
    ]
    if (mine) {
      for (const text of parts as Phaser.GameObjects.Text[]) text.setShadow(0, 0, '', 0)
      parts.unshift(this.add.graphics().fillStyle(0xffe066).fillRoundedRect(-350, -21, 700, 42, 12))
    }
    const row = this.add.container(640, 112 + index * 44, parts).setDepth(UI_DEPTH)
    return score ? row : row.each((text: Phaser.GameObjects.Text) => text.setAlpha(0.35))
  }

  private throwConfetti() {
    const confetti = this.add
      .particles(0, 0, makeSparkTexture(this), {
        emitting: false,
        angle: { min: 230, max: 310 },
        speed: { min: 350, max: 850 },
        gravityY: 700,
        lifespan: { min: 1800, max: 3000 },
        scaleX: { min: 0.6, max: 1.2 },
        scaleY: { min: 0.4, max: 1.8 },
        rotate: { start: 0, end: 720 },
        tint: [0xffe066, 0xff5d8f, 0x4cc9f0, 0x3ddc97, 0xffffff],
      })
      .setDepth(UI_DEPTH + 1)
    confetti.explode(70, 200, 720)
    confetti.explode(70, 1080, 720)
  }
}
