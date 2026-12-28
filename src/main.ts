import * as Phaser from 'phaser'
import { enableSounds } from './game/sounds'
import { THEME } from './game/theme'
import { Boot } from './game/scenes/Boot'
import { Drones } from './game/scenes/Drones'
import { Initials } from './game/scenes/Initials'
import { Lightning } from './game/scenes/Lightning'
import { Menu } from './game/scenes/Menu'
import { Results } from './game/scenes/Results'
import { Title } from './game/scenes/Title'
import { TopScores } from './game/scenes/TopScores'

enableSounds()

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: THEME.sky,
  // Our own sounds.ts makes the sound, so Phaser's audio stays off.
  audio: { noAudio: true },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 1280,
    height: 720,
  },

  scene: [Boot, Title, Menu, Lightning, Drones, Results, Initials, TopScores],
})

if (import.meta.env.DEV) window.game = game
