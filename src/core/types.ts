export const GAME_IDS = ['lightning', 'drones'] as const
export type GameId = (typeof GAME_IDS)[number]

/** What a finished game hands to the results screen. */
export type GameResult = {
  game: GameId
  /** Milliseconds for lightning (lower is better), points for drones. */
  score: number
  /** Smaller numbers to show below the score. `best` ones stand out. */
  stats: { label: string; value: string; best?: boolean }[]
}
