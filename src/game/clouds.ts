import * as Phaser from 'phaser'
import { prefersReducedMotion } from './motion'
import { THEME } from './theme'

/** A puffy cloud that drifts slowly from side to side. */
export function drawCloud(scene: Phaser.Scene, x: number, y: number, scale: number) {
  const puffs = [
    [-130, 25, 170, 110],
    [-50, -25, 190, 150],
    [60, -15, 180, 140],
    [140, 30, 160, 100],
    [0, 45, 330, 90],
  ].map(([dx, dy, w, h]) => scene.add.ellipse(dx, dy, w, h, THEME.cloud))

  const cloud = scene.add.container(x, y, puffs).setScale(scale)
  if (prefersReducedMotion()) return cloud

  scene.tweens.add({
    targets: cloud,
    x: x + Phaser.Math.Between(25, 45),
    duration: Phaser.Math.Between(4000, 7000),
    ease: 'Sine.easeInOut',
    yoyo: true,
    repeat: -1,
  })
  return cloud
}
