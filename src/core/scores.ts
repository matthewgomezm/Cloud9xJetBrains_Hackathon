import { GAME_IDS, type GameId } from './types'

export type Score = {
  id: string
  game: GameId
  initials: string
  score: number
  /** Milliseconds since 1970, from Date.now(). */
  createdAt: number
}

/** The parts of the browser's localStorage we use, so tests can pass in a stand-in. */
export type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

const KEY = 'skyarcade.scores.v1'

/** Up to 3 capital letters or digits, or null if there is nothing usable. */
export function cleanInitials(raw: string): string | null {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || null
}

/** Saves a score. Returns false if the browser refused, such as when storage is full. */
export function addScore(store: Store, score: Score): boolean {
  try {
    store.setItem(KEY, JSON.stringify([...loadScores(store), score]))
    return true
  } catch {
    return false
  }
}

export function loadScores(store: Store): Score[] {
  try {
    const saved: unknown = JSON.parse(store.getItem(KEY) ?? '[]')
    return Array.isArray(saved) ? saved.filter(isScore) : []
  } catch {
    return []
  }
}

export function clearScores(store: Store): void {
  store.removeItem(KEY)
}

/** The best scores from the same calendar day as `now`, best first. */
export function topToday(scores: Score[], game: GameId, now: Date, limit = 10): Score[] {
  const today = now.toDateString()
  return scores
    .filter((s) => s.game === game && new Date(s.createdAt).toDateString() === today)
    .sort((a, b) => (game === 'lightning' ? a.score - b.score : b.score - a.score) || a.createdAt - b.createdAt)
    .slice(0, limit)
}

/** The place a new score would take today. Equal scores that came first stay ahead of it. */
export function placeToday(scores: Score[], game: GameId, score: number, now: Date): number {
  const atLeastAsGood = (s: Score) => (game === 'lightning' ? s.score <= score : s.score >= score)
  return topToday(scores, game, now, Infinity).filter(atLeastAsGood).length + 1
}

export function toCsv(scores: Score[]): string {
  const rows = scores.map((s) => [s.game, s.initials, s.score, new Date(s.createdAt).toISOString()].join(','))
  return ['game,initials,score,time', ...rows].join('\n') + '\n'
}

/** Checks data read back from storage, which could be damaged or from an older version. */
function isScore(value: unknown): value is Score {
  const s = value as Score | null
  return (
    typeof s?.id === 'string' &&
    GAME_IDS.includes(s.game) &&
    typeof s.initials === 'string' &&
    Number.isFinite(s.score) &&
    Number.isFinite(s.createdAt)
  )
}
