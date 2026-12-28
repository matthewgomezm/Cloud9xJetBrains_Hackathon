export type DroneKind = 'normal' | 'racer' | 'electric' | 'swarm'

/** `worth` multiplies a drone's points. `life` multiplies how long it stays, so less means faster. */
export const DRONE_KINDS: Record<DroneKind, { worth: number; life: number }> = {
  normal: { worth: 1, life: 1 },
  racer: { worth: 3, life: 0.7 },
  electric: { worth: 2, life: 1.2 },
  swarm: { worth: 2, life: 1.2 },
}

/** How long Storm Surge lasts after an electric drone is hit. */
export const SURGE_MS = 5000
/** How long extra drones keep coming after a swarm drone is hit. */
export const SWARM_MS = 5000

/** Every this many drones, one is a racer. */
const RACER_EVERY = 4
/** When each power-up drone arrives, in milliseconds. Spaced so one power-up can finish before the next. */
const POWER_UPS: { at: number; kind: DroneKind }[] = [
  { at: 7000, kind: 'electric' },
  { at: 12_500, kind: 'swarm' },
  { at: 18_000, kind: 'electric' },
  { at: 23_500, kind: 'swarm' },
]

/** Decides which kind of drone comes next. It isn't random, so every player gets the same chances. */
export class DroneSchedule {
  private count = 0
  private powerUpsSent = 0

  next(playedMs: number): DroneKind {
    const powerUp = POWER_UPS[this.powerUpsSent]
    if (powerUp && playedMs >= powerUp.at) {
      this.powerUpsSent++
      return powerUp.kind
    }
    this.count++
    return this.count % RACER_EVERY === 0 ? 'racer' : 'normal'
  }
}

/** The rules of one Storm Drones game. It knows nothing about drawing. */
export class AimRun {
  hits = 0
  misses = 0
  streak = 0
  bestStreak = 0
  private points = 0
  private totalMs = 0

  /** Counts a hit and returns the points it earned, before accuracy is applied. */
  hit(msToHit: number, worth = 1): number {
    this.hits++
    this.streak++
    this.bestStreak = Math.max(this.bestStreak, this.streak)
    this.totalMs += msToHit

    return this.earn(worth)
  }

  /** A drone caught by Storm Surge's lightning. It earns points, but wasn't aimed at, so nothing else changes. */
  zap(worth = 1): number {
    return this.earn(worth)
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

  private earn(worth: number): number {
    const earned = 100 * this.multiplier * worth
    this.points += earned
    return earned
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
