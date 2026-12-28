import * as Phaser from 'phaser'

/** One palette and font for every screen. */
export const THEME = {
  sky: '#0b1630',
  skyLit: '#3d5a99',
  cloud: 0x51618a,
  ground: 0x070e20,
  panel: 0x1d3a6e,
  panelHover: 0x2b56a0,
  text: '#f2f7ff',
  accent: '#ffe066',
  font: 'system-ui, sans-serif',
}

/** The name the arcade font is loaded under. If it fails to load, a plain monospaced font is used. */
export const ARCADE_FONT = 'ArcadePixels'

/** Scores, times and other numbers during a game, in a chunky arcade font. */
export function makeArcadeText(scene: Phaser.Scene, x: number, y: number, text: string, size: number, color = THEME.text) {
  return makeText(scene, x, y, text, size, color)
    .setFontFamily(`${ARCADE_FONT}, monospace`)
    .setShadow(0, 3, '#050a1c', 0, false, true)
}

export function makeText(scene: Phaser.Scene, x: number, y: number, text: string, size: number, color = THEME.text) {
  return scene.add
    .text(x, y, text, {
      fontFamily: THEME.font,
      fontSize: `${size}px`,
      color,
      // Room above and below, or the tails of letters like g and y get cut off.
      padding: { y: Math.ceil(size * 0.15) },
    })
    .setOrigin(0.5)
}

export function makeButton(scene: Phaser.Scene, x: number, y: number, label: string, onClick: () => void, width = 420, height = 200) {
  const box = scene.add.rectangle(x, y, width, height, THEME.panel).setInteractive({ useHandCursor: true })
  makeText(scene, x, y, label, 36)
  box.on('pointerover', () => box.setFillStyle(THEME.panelHover))
  box.on('pointerout', () => box.setFillStyle(THEME.panel))
  box.on('pointerdown', onClick)
  return box
}
