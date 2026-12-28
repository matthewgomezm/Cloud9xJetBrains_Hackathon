import type { GameId } from '../core/types'

/** What the shared screens need to know about each game. */
export const GAMES: Record<GameId, { title: string; scene: string; format: (score: number) => string }> = {
  lightning: { title: 'Lightning Strike', scene: 'Lightning', format: (score) => `${score} ms` },
  drones: { title: 'Storm Drones', scene: 'Drones', format: (score) => `${score} pts` },
}
