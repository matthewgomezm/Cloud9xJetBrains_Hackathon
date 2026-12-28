/// <reference types="vite/client" />

interface Window {
  /** The running game, for browser tests. Only set in development, never in the released game. */
  game?: import('phaser').Game
}
