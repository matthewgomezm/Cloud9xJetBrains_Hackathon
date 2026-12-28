import * as Phaser from 'phaser'
import { isMuted, play, toggleMuted } from './sounds'
import { UI_DEPTH } from './ui'

/** A speaker in the top right corner that turns sound on and off. The M key does the same. */
export function addMuteButton(scene: Phaser.Scene): void {
  const icon = scene.add.graphics({ x: 1225, y: 50 }).setDepth(UI_DEPTH)
  const draw = () => {
    icon.clear().fillStyle(0xf2f7ff)
    icon.fillRect(-18, -8, 10, 16).fillTriangle(-10, -6, 4, -18, 4, 18).fillTriangle(-10, -6, 4, 18, -10, 6)
    if (isMuted()) icon.lineStyle(4, 0xff7a6b).lineBetween(10, -8, 24, 8).lineBetween(24, -8, 10, 8)
    else {
      icon.lineStyle(4, 0xf2f7ff)
      icon.beginPath().arc(4, 0, 10, -0.9, 0.9).strokePath()
      icon.beginPath().arc(4, 0, 19, -0.9, 0.9).strokePath()
    }
  }
  const toggle = () => {
    toggleMuted()
    draw()
    play('press')
  }
  draw()
  scene.add
    .zone(1228, 50, 76, 64)
    .setInteractive({ useHandCursor: true })
    .on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, toggle)
  addMuteKey(scene, toggle)
}

/** Every screen has this except the initials screen, where M is a letter. */
export function addMuteKey(scene: Phaser.Scene, toggle: () => void = toggleMuted): void {
  scene.input.keyboard?.on(Phaser.Input.Keyboard.Events.KEY_DOWN + 'M', (event: KeyboardEvent) => {
    if (!event.repeat && !event.ctrlKey && !event.metaKey) toggle()
  })
}
