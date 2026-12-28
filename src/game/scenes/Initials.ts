import * as Phaser from 'phaser'
import { type Score, addScore, cleanInitials } from '../../core/scores'
import type { GameResult } from '../../core/types'
import { GAMES } from '../games'
import { watchIdle } from '../idle'
import { store } from '../store'
import { THEME, makeButton, makeText } from '../theme'

/** Asks for up to 3 initials, then saves the score. Leaving any other way saves nothing. */
export class Initials extends Phaser.Scene {
  private result!: GameResult
  private typed = ''
  private saved = false
  private letters!: Phaser.GameObjects.Text
  private hint!: Phaser.GameObjects.Text

  constructor() {
    super('Initials')
  }

  create(result: GameResult) {
    watchIdle(this)
    this.result = result
    this.typed = ''
    this.saved = false

    makeText(this, 640, 120, `${GAMES[result.game].title}: ${GAMES[result.game].format(result.score)}`, 36)
    makeText(this, 640, 210, 'Type your initials', 44)
    this.letters = makeText(this, 640, 340, '', 120, THEME.accent)
    this.hint = makeText(this, 640, 440, '', 28)
    makeButton(this, 470, 560, 'Save', () => this.save(), 300, 100)
    makeButton(this, 810, 560, 'Skip', () => this.scene.start('Menu'), 300, 100)

    this.input.keyboard?.on(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, this.onKey, this)
    this.showLetters()
  }

  private onKey(event: KeyboardEvent) {
    // Leave browser shortcuts such as Ctrl+R alone, and ignore keys being held down.
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return

    if (event.key === 'Enter') return this.save()
    if (event.key === 'Backspace') this.typed = this.typed.slice(0, -1)
    else if (event.key.length === 1) this.typed = cleanInitials(this.typed + event.key) ?? ''
    this.showLetters()
  }

  private showLetters() {
    this.letters.setText(this.typed.padEnd(3, '_').split('').join(' '))
    this.hint.setText('Press Enter to save')
  }

  private save() {
    // The screen changes a moment later, so a second quick Enter could save twice.
    if (this.saved) return

    const initials = cleanInitials(this.typed)
    if (!initials) {
      this.hint.setText('Type at least one letter or number')
      return
    }
    const { game, score } = this.result
    const entry: Score = { id: crypto.randomUUID(), game, initials, score, createdAt: Date.now() }
    this.saved = addScore(store, entry)
    if (this.saved) this.scene.start('TopScores', { game, id: entry.id })
    else this.hint.setText("This browser couldn't save the score")
  }
}
