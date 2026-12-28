/** The rules of one Storm Drones game. It knows nothing about drawing. */
export class AimRun {
  hits = 0
  misses = 0
  streak = 0
  bestStreak = 0
  private points = 0
  private totalMs = 0

  /** Counts a hit and returns the points it earned, before accuracy is applied. */
  hit(msToHit: number): number {
    this.hits++
    this.streak++
    this.bestStreak = Math.max(this.bestStreak, this.streak)
    this.totalMs += msToHit

    const earned = 100 * this.multiplier
    this.points += earned
    return earned
  }

  /** The player clicked, but not on a drone. */
  miss(): void {
    this.misses++
    this.streak = 0
  }

  /** A drone got away. That ends the streak, but it wasn't a bad click, so accuracy is unchanged. */
  expire(): void {
    this.streak = 0
  }

  /** 1 at first, going up by 1 every 5 hits in a row, to at most 4. */
  get multiplier(): number {
    return Math.min(1 + Math.floor(this.streak / 5), 4)
  }

  /** From 0 to 1. */
  get accuracy(): number {
    return this.hits === 0 ? 0 : this.hits / (this.hits + this.misses)
  }

  get avgMs(): number {
    return this.hits === 0 ? 0 : Math.round(this.totalMs / this.hits)
  }

  get score(): number {
    return Math.round(this.points * this.accuracy)
  }

  /** How big the next drone is. A longer streak means smaller drones. */
  get targetRadius(): number {
    return Math.max(26, 48 - this.streak)
  }

  /** How long the next drone stays. A longer streak means less time. */
  get targetLifeMs(): number {
    return Math.max(1000, 2200 - this.streak * 50)
  }
}
