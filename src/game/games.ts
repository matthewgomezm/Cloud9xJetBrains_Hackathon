import type { GameId } from '../core/types'
import { DUSK, NIGHT } from './sky'

type GameInfo = {
  title: string
  scene: string
  /** One short line for the menu. */
  about: string
  /** What the score measures. */
  scoreName: string
  format: (score: number) => string
  /** The sky behind its results. */
  skyColors: number[]
}

/** What the shared screens need to know about each game. */
export const GAMES: Record<GameId, GameInfo> = {
  lightning: {
    title: 'Lightning Strike',
    scene: 'Lightning',
    about: 'Reaction and flick aim',
    scoreName: 'Average time to hit the bolt',
    format: (score) => `${score} ms`,
    skyColors: NIGHT,
  },
  drones: {
    title: 'Storm Drones',
    scene: 'Drones',
    about: 'Aim and speed',
    scoreName: 'Score',
    format: (score) => `${score} pts`,
    skyColors: DUSK,
  },
}
