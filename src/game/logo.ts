import * as Phaser from 'phaser'
import { THEME } from './theme'

/** Writes SKY ARCADE in gold. Each letter is its own Text object, so a scene can animate them. */
export function drawLogo(scene: Phaser.Scene, centerX: number, y: number, size: number): Phaser.GameObjects.Text[] {
  const letters = 'SKY ARCADE'.split('').map((letter) => makeLetter(scene, letter, size))
  let x = centerX - letters.reduce((sum, { width }) => sum + width, 0) / 2

  return letters.map(({ text, width }) => {
    text.setPosition(x + width / 2, y)
    x += width
    return text
  })
}

function makeLetter(scene: Phaser.Scene, letter: string, size: number) {
  const outline = size * 0.1
  const padding = size * 0.1
  const text = scene.add
    .text(0, 0, letter, {
      fontFamily: THEME.font,
      fontSize: `${size}px`,
      fontStyle: '900',
      stroke: '#14285a',
      strokeThickness: outline,
      padding: { x: padding, y: padding },
      shadow: { offsetX: 0, offsetY: size * 0.06, color: '#050a1c', blur: size * 0.07, stroke: true, fill: true },
    })
    .setOrigin(0.5)
    .setDepth(10)

  const gold = text.context.createLinearGradient(0, 0, 0, text.height)
  gold.addColorStop(0.2, '#ffffff')
  gold.addColorStop(0.55, '#ffe066')
  gold.addColorStop(0.85, '#ff9f1c')
  text.setFill(gold)

  // Leave out the padding and half the outline, so letters sit side by side.
  return { text, width: letter === ' ' ? size * 0.37 : text.width - padding * 2 - outline * 0.45 }
}
