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
