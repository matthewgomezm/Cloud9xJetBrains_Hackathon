import * as Phaser from 'phaser'
import { prefersReducedMotion } from './motion'
import { play } from './sounds'
import { THEME, makeText } from './theme'

const WIDTH = 420
const HEIGHT = 300

type TileText = { title: string; about: string; score: string }

/** A game's tile on the menu. It pops in, then lifts and lights up under the mouse. */
export function makeTile(
  scene: Phaser.Scene,
  x: number,
  y: number,
  icon: Phaser.GameObjects.Container,
  { title, about, score }: TileText,
  onClick: () => void,
) {
  const card = scene.add.graphics()
  card.fillStyle(0x050a1c, 0.45).fillRoundedRect(-WIDTH / 2, -HEIGHT / 2 + 12, WIDTH, HEIGHT, 28)
  card.fillLinearGradient(0, -HEIGHT / 2, 0, HEIGHT / 2, [0x2f59a6, 0x182f63])
  card.fillRoundedRect(-WIDTH / 2, -HEIGHT / 2, WIDTH, HEIGHT, 28)
  card.lineStyle(3, 0x6f93d6, 0.7).strokeRoundedRect(-WIDTH / 2, -HEIGHT / 2, WIDTH, HEIGHT, 28)

  const highlight = scene.add.graphics().setAlpha(0)
  highlight.lineStyle(14, 0xffe066, 0.25).strokeRoundedRect(-WIDTH / 2, -HEIGHT / 2, WIDTH, HEIGHT, 28)
  highlight.lineStyle(4, 0xffe066).strokeRoundedRect(-WIDTH / 2, -HEIGHT / 2, WIDTH, HEIGHT, 28)

  const tile = scene.add
    .container(x, y, [
      card,
      highlight,
      icon.setPosition(0, -66),
      makeText(scene, 0, 38, title, 38).setFontStyle('bold'),
      makeText(scene, 0, 78, about, 22, '#c3d3f5'),
      makeText(scene, 0, 118, score, 22, THEME.accent),
    ])
    .setDepth(8)

  const still = prefersReducedMotion()
  const setLifted = (lifted: boolean) => {
    scene.tweens.killTweensOf([tile, highlight])
    scene.tweens.add({ targets: highlight, alpha: lifted ? 1 : 0, duration: 150 })
    const lift = lifted && !still
    scene.tweens.add({ targets: tile, y: lift ? y - 12 : y, scale: lift ? 1.04 : 1, duration: 180, ease: 'Back.easeOut' })
  }

  // The mouse is checked against this still area, not the moving tile. Otherwise a tile could
  // lift away from the mouse, drop back under it, and flicker.
  scene.add
    .zone(x, y, WIDTH, HEIGHT)
    .setInteractive({ useHandCursor: true })
    .on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => setLifted(true))
    .on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => setLifted(false))
    .on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
      play('press')
      onClick()
    })

  if (!still) {
    tile.setScale(0.7)
    scene.tweens.add({ targets: tile, scale: 1, duration: 350, ease: 'Back.easeOut' })
  }
}
