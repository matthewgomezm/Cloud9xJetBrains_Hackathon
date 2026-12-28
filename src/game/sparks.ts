import * as Phaser from 'phaser'

/** Makes a small white dot for spark effects, once, and returns its name. */
export function makeSparkTexture(scene: Phaser.Scene): string {
  if (!scene.textures.exists('spark')) {
    const pen = scene.make.graphics({}, false)
    pen.fillStyle(0xffffff).fillCircle(5, 5, 5).generateTexture('spark', 10, 10)
    pen.destroy()
  }
  return 'spark'
}

/** Makes a soft round puff for flames, smoke and nebulae, once, and returns its name. */
export function makePuffTexture(scene: Phaser.Scene): string {
  if (!scene.textures.exists('puff')) {
    const pen = scene.make.graphics({}, false)
    pen.fillRadialGradient(32, 32, 0, 32, [0xffffff, { color: 0xffffff, alpha: 0 }]).fillCircle(32, 32, 32)
    pen.generateTexture('puff', 64, 64)
    pen.destroy()
  }
  return 'puff'
}
