import { pickDifferent } from './bolt'

export const ROUNDS = 5
/** People cannot react faster than this, so a quicker click was a guess. */
export const FASTEST_HUMAN_MS = 80

/** Quick, medium and long waits, in milliseconds. */
const WAITS = [
  [700, 1500],
  [1500, 3200],
  [3200, 5500],
]

/** Decides how long to wait before each strike, so players cannot learn a rhythm. */
export class StrikeClock {
  private lastKind = -1

  next(): number {
    this.lastKind = pickDifferent(WAITS.length, this.lastKind)
    const [min, max] = WAITS[this.lastKind]
    return min + Math.random() * (max - min)
  }
}

/** The rules of one Lightning Strike game. It knows nothing about drawing. */
export class ReactionRun {
  readonly times: number[] = []
  /** When the current strike appeared, or null while waiting for one. */
  private struckAt: number | null = null

  strike(at: number): void {
    this.struckAt = at
  }

  click(at: number): 'early' | 'hit' | 'ignored' {
    if (this.done) return 'ignored'

    const ms = this.struckAt === null ? -1 : at - this.struckAt
    this.struckAt = null
    if (ms < FASTEST_HUMAN_MS) return 'early'

    this.times.push(ms)
    return 'hit'
  }

  get done(): boolean {
    return this.times.length >= ROUNDS
  }

  get averageMs(): number {
    if (this.times.length === 0) return 0
    return Math.round(this.times.reduce((sum, ms) => sum + ms, 0) / this.times.length)
  }
}
