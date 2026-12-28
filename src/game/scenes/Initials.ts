import * as Phaser from 'phaser'
import { type Score, addScore, cleanInitials } from '../../core/scores'
import type { GameResult } from '../../core/types'
import { GAMES } from '../games'
import { watchIdle } from '../idle'
import { prefersReducedMotion } from '../motion'
import { Sky } from '../sky'
import { play } from '../sounds'
import { store } from '../store'
import { THEME, makeArcadeText, makeText } from '../theme'
import { UI_DEPTH, drawPanel, makeButton } from '../ui'

/** Where each initial goes. */
const SLOTS = [490, 640, 790]

/** Asks for up to 3 initials, then saves the score. Leaving any other way saves nothing. */
export class Initials extends Phaser.Scene {
  private result!: GameResult
  private typed = ''
  private saved = false
  private sky!: Sky
  /** One text per initial, each in its own box. */
  private letters!: Phaser.GameObjects.Text[]
  /** The line under the next letter to type. */
  private cursor!: Phaser.GameObjects.Rectangle
  private hint!: Phaser.GameObjects.Text

  constructor() {
    super('Initials')
  }

  create(result: GameResult) {
    watchIdle(this)
    this.result = result
    this.typed = ''
    this.saved = false

    const { title, format, skyColors } = GAMES[result.game]
    this.sky = new Sky(this, skyColors)
    this.sky.speed = prefersReducedMotion() ? 0 : 0.03

    drawPanel(this, 640, 275, 760, 440)
    makeText(this, 640, 100, title, 30, '#c3d3f5').setDepth(UI_DEPTH)
    makeArcadeText(this, 640, 148, format(result.score), 34, THEME.accent).setDepth(UI_DEPTH)
    makeText(this, 640, 215, 'Type your initials', 36).setFontStyle('bold').setDepth(UI_DEPTH)

    const boxes = this.add.graphics().setDepth(UI_DEPTH)
    for (const x of SLOTS) {
      boxes.fillStyle(0x182f63).fillRoundedRect(x - 60, 260, 120, 130, 18)
      boxes.lineStyle(3, 0x6f93d6).strokeRoundedRect(x - 60, 260, 120, 130, 18)
    }
    this.letters = SLOTS.map((x) => makeArcadeText(this, x, 328, '', 72, THEME.accent).setDepth(UI_DEPTH))
    this.cursor = this.add.rectangle(SLOTS[0], 368, 72, 8, 0xffe066).setDepth(UI_DEPTH)
    this.tweens.add({ targets: this.cursor, alpha: 0.15, duration: 600, yoyo: true, repeat: -1 })

    this.hint = makeText(this, 640, 440, '', 26).setDepth(UI_DEPTH)
    makeButton(this, 470, 584, 'Save', () => this.save(), true)
    makeButton(this, 810, 584, 'Skip', () => this.scene.start('Menu'))

    this.input.keyboard?.on(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, this.onKey, this)
    this.showLetters()
  }

  update(_time: number, delta: number) {
    this.sky.update(delta)
  }

  private onKey(event: KeyboardEvent) {
    // Leave browser shortcuts such as Ctrl+R alone, and ignore keys being held down.
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return

    if (event.key === 'Enter') return this.save()
    const before = this.typed
    if (event.key === 'Backspace') this.typed = this.typed.slice(0, -1)
    else if (event.key.length === 1) this.typed = cleanInitials(this.typed + event.key) ?? ''
    if (this.typed !== before) play('key')
    this.showLetters()
  }

  private showLetters() {
    this.letters.forEach((letter, i) => letter.setText(this.typed[i] ?? ''))
    this.cursor.setVisible(this.typed.length < 3).setX(SLOTS[Math.min(this.typed.length, 2)])
    this.hint.setText('Press Enter to save')
  }

  private save() {
    // The screen changes a moment later, so a second quick Enter could save twice.
    if (this.saved) return

    const initials = cleanInitials(this.typed)
    if (!initials) {
      this.hint.setText('Type at least one letter or number')
      play('miss')
      return
    }
    const { game, score } = this.result
    const entry: Score = { id: crypto.randomUUID(), game, initials, score, createdAt: Date.now() }
    this.saved = addScore(store, entry)
    if (this.saved) this.scene.start('TopScores', { game, id: entry.id })
    else this.hint.setText("This browser couldn't save the score")
  }
}
