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

export function makeText(scene: Phaser.Scene, x: number, y: number, text: string, size: number, color = THEME.text) {
  return scene.add
    .text(x, y, text, { fontFamily: THEME.font, fontSize: `${size}px`, color })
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
