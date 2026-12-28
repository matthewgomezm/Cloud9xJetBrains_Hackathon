import * as Phaser from 'phaser'
import { ROUNDS, ReactionRun, StrikeClock } from '../../core/reaction'
import type { GameResult } from '../../core/types'
import { abandonWhenHidden, watchIdle } from '../idle'
import { Storm } from '../storm'
import { THEME, makeText } from '../theme'

const TEXT_DEPTH = 10

type Phase = 'intro' | 'waiting' | 'struck' | 'between'

export class Lightning extends Phaser.Scene {
  private run!: ReactionRun
  private phase!: Phase
  private clock!: StrikeClock
  private storm!: Storm
  private message!: Phaser.GameObjects.Text
  private detail!: Phaser.GameObjects.Text
  private roundText!: Phaser.GameObjects.Text
  private strikeTimer?: Phaser.Time.TimerEvent

  constructor() {
    super('Lightning')
  }

  // Phaser reuses this object for every game, so everything is reset here.
  create() {
    watchIdle(this)
    abandonWhenHidden(this)
    this.run = new ReactionRun()
    this.phase = 'intro'
    this.clock = new StrikeClock()
    this.storm = new Storm(this)

    this.roundText = makeText(this, 640, 40, '', 28).setDepth(TEXT_DEPTH)
    this.message = makeText(this, 640, 650, 'Click the lightning bolt as fast as you can', 40).setDepth(TEXT_DEPTH)
    this.detail = makeText(this, 640, 695, 'Click anywhere to begin', 24, THEME.accent).setDepth(TEXT_DEPTH)

    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.onClick, this)
    // Clicks on the empty bars beside the game count too: they start it, and can be early or miss.
    this.input.on(Phaser.Input.Events.POINTER_DOWN_OUTSIDE, this.onClick, this)
  }

  private onClick(pointer: Phaser.Input.Pointer) {
    if (this.phase === 'between') return
    if (this.phase === 'intro') return this.waitForStrike()

    // A miss costs time: the clock keeps running until the bolt is hit.
    if (this.phase === 'struck' && !this.storm.isOnBolt(pointer.x, pointer.y)) {
      this.message.setText('Missed! Hit the bolt')
      return
    }

    // The browser's own timestamp is when the click happened, not when we got around to it.
    const result = this.run.click(pointer.event.timeStamp)
    if (result === 'early') {
      this.pauseThen('Too early!', 'Wait for the lightning', () => this.waitForStrike())
    } else if (result === 'hit') {
      this.storm.burst(pointer.x, pointer.y)
      const ms = Math.round(this.run.times[this.run.times.length - 1])
      this.pauseThen(`${ms} ms`, '', () => (this.run.done ? this.finish() : this.waitForStrike()))
    }
  }

  private waitForStrike() {
    this.phase = 'waiting'
    this.roundText.setText(`Round ${this.run.times.length + 1} of ${ROUNDS}`)
    this.message.setText('Wait for it...')
    this.detail.setText('')
    this.storm.prepare()
    this.strikeTimer = this.time.delayedCall(this.clock.next(), () => this.strike())
  }

  private strike() {
    this.phase = 'struck'
    this.storm.strike()
    this.message.setText('HIT THE BOLT!')
    // Start timing once this frame has been drawn, not when we asked for it.
    this.game.events.once(Phaser.Core.Events.POST_RENDER, () => this.run.strike(performance.now()))
  }

  /** Shows a message for a moment, ignoring clicks, then moves on. */
  private pauseThen(message: string, detail: string, next: () => void) {
    this.phase = 'between'
    this.strikeTimer?.remove()
    this.storm.calm()
    this.message.setText(message)
    this.detail.setText(detail)
    this.time.delayedCall(1000, next)
  }

  private finish() {
    const fastest = Math.round(Math.min(...this.run.times))
    const result: GameResult = {
      game: 'lightning',
      score: this.run.averageMs,
      headline: `${this.run.averageMs} ms average`,
      lines: [`Fastest: ${fastest} ms`, `Rounds: ${this.run.times.map((ms) => Math.round(ms)).join('  ')}`],
    }
    this.scene.start('Results', result)
  }
}
