import * as Phaser from 'phaser'
import type { GameId } from '../core/types'
import { prefersReducedMotion } from './motion'

/** The picture on each game's menu tile, centered on (0, 0). */
export const ICONS: Record<GameId, (scene: Phaser.Scene) => Phaser.GameObjects.Container> = {
  lightning: drawBoltIcon,
  drones: drawDrone,
}

function drawBoltIcon(scene: Phaser.Scene) {
  const shape = [[14, -62], [-34, 10], [-4, 10], [-16, 62], [36, -14], [6, -14], [30, -62]]
  const bolt = scene.add.graphics()
  bolt.fillLinearGradient(0, -62, 0, 62, [0xfff6c9, 0xffe066, 0xff9f1c]).fillPoints(toVectors(shape), true)
  return scene.add.container(0, 0, [bolt.setScale(0.9)])
}

/** How far a drone's drawing reaches from its center, rotors included, before scaling. */
export const DRONE_REACH = { side: 94, up: 47, down: 28 }

/** A drone with spinning rotors. Also used in Storm Drones. */
export function drawDrone(scene: Phaser.Scene) {
  const drone = scene.add.graphics()
  drone.lineStyle(9, 0x8799bd).lineBetween(-62, -26, 62, -26)
  drone.fillStyle(0x8799bd).fillRect(-66, -38, 8, 20).fillRect(58, -38, 8, 20)
  drone.fillLinearGradient(0, -30, 0, 32, [0xf2f7ff, 0x8799bd]).fillRoundedRect(-38, -30, 76, 58, 20)
  drone.fillStyle(0x14285a).fillCircle(0, 0, 18)
  drone.fillStyle(0xff5d5d).fillCircle(0, 0, 10)
  drone.fillStyle(0xffffff, 0.8).fillCircle(-4, -4, 3)

  const rotors = [-62, 62].map((x) => scene.add.ellipse(x, -42, 64, 9, 0xbfe9ff, 0.85))
  if (!prefersReducedMotion()) {
    scene.tweens.add({ targets: rotors, scaleX: 0.25, duration: 90, yoyo: true, repeat: -1 })
  }
  const body = scene.add.container(0, 0, [...rotors, drone])
  // The rotors spin forever, so stop them when the drone goes.
  body.once(Phaser.GameObjects.Events.DESTROY, () => scene.tweens.killTweensOf(rotors))
  return body
}

function toVectors(points: number[][]) {
  return points.map(([x, y]) => new Phaser.Math.Vector2(x, y))
}
