import * as Phaser from 'phaser'
import { play } from './sounds'
import { THEME, makeText } from './theme'

/** In front of the sky and its clouds. */
export const UI_DEPTH = 8

/** A rounded, see-through card to put text on. */
export function drawPanel(scene: Phaser.Scene, x: number, y: number, width: number, height: number) {
  const panel = scene.add.graphics({ x, y }).setDepth(UI_DEPTH)
  panel.fillStyle(0x050a1c, 0.72).fillRoundedRect(-width / 2, -height / 2, width, height, 28)
  panel.lineStyle(3, 0x6f93d6, 0.6).strokeRoundedRect(-width / 2, -height / 2, width, height, 28)
  return panel
}

/** A rounded button that lights up under the mouse. The main one on a screen is gold. */
export function makeButton(scene: Phaser.Scene, x: number, y: number, label: string, onClick: () => void, main = false) {
  const width = 290
  const height = 84
  const draw = (pen: Phaser.GameObjects.Graphics, top: number, bottom: number, edge: number) => {
    pen.fillStyle(0x050a1c, 0.5).fillRoundedRect(-width / 2, -height / 2 + 7, width, height, 24)
    pen.fillLinearGradient(0, -height / 2, 0, height / 2, [top, bottom]).fillRoundedRect(-width / 2, -height / 2, width, height, 24)
    pen.lineStyle(3, edge).strokeRoundedRect(-width / 2, -height / 2, width, height, 24)
  }
  const normal = scene.add.graphics()
  const lit = scene.add.graphics().setVisible(false)
  if (main) {
    draw(normal, 0xffe066, 0xf59f1c, 0xfff3b0)
    draw(lit, 0xfff3b0, 0xffc233, 0xffffff)
  } else {
    draw(normal, 0x2f59a6, 0x182f63, 0x6f93d6)
    draw(lit, 0x3f72cc, 0x24458c, 0xffe066)
  }
  const text = makeText(scene, 0, 0, label, 32, main ? '#1a1540' : THEME.text).setFontStyle('bold')

  return scene.add
    .container(x, y, [normal, lit, text])
    .setDepth(UI_DEPTH)
    .setSize(width, height)
    .setInteractive({ useHandCursor: true })
    .on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => lit.setVisible(true))
    .on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => lit.setVisible(false))
    .on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
      play('press')
      onClick()
    })
}
