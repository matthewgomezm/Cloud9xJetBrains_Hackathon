import type { GameId } from '../core/types'

type GameInfo = {
  title: string
  scene: string
  /** One short line for the menu. */
  about: string
  format: (score: number) => string
}

/** What the shared screens need to know about each game. */
export const GAMES: Record<GameId, GameInfo> = {
  lightning: {
    title: 'Lightning Strike',
    scene: 'Lightning',
    about: 'Reaction and flick aim',
    format: (score) => `${score} ms`,
  },
  drones: {
    title: 'Storm Drones',
    scene: 'Drones',
    about: 'Aim and speed',
    format: (score) => `${score} pts`,
  },
}
