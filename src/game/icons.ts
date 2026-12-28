import * as Phaser from 'phaser'
import type { DroneKind } from '../core/aim'
import type { GameId } from '../core/types'
import { prefersReducedMotion } from './motion'

/** The picture on each game's menu tile, centered on (0, 0). */
export const ICONS: Record<GameId, (scene: Phaser.Scene) => Phaser.GameObjects.Container> = {
  lightning: drawBoltIcon,
  drones: (scene) => drawDrone(scene),
}

function drawBoltIcon(scene: Phaser.Scene) {
  const shape = [[14, -62], [-34, 10], [-4, 10], [-16, 62], [36, -14], [6, -14], [30, -62]]
  const bolt = scene.add.graphics()
  bolt.fillLinearGradient(0, -62, 0, 62, [0xfff6c9, 0xffe066, 0xff9f1c]).fillPoints(toVectors(shape), true)
  return scene.add.container(0, 0, [bolt.setScale(0.9)])
}

/** How far a drone's drawing reaches from its center, rotors included, before scaling. */
export const DRONE_REACH = { side: 94, up: 47, down: 28 }

const DRONE_COLORS: Record<DroneKind, { hull: number[]; arms: number; eye: number; rotor: number }> = {
  normal: { hull: [0xf2f7ff, 0x8799bd], arms: 0x8799bd, eye: 0xff5d5d, rotor: 0xbfe9ff },
  racer: { hull: [0xff7a6b, 0xb3202c], arms: 0x7d1a26, eye: 0xffe066, rotor: 0xffc9c2 },
  electric: { hull: [0x7df3ff, 0x1c7fd6], arms: 0x1763a8, eye: 0xffe066, rotor: 0xe6fdff },
  swarm: { hull: [0xc8f78e, 0x3d9e4f], arms: 0x2b6e3a, eye: 0xffffff, rotor: 0xe9ffd6 },
}

/** A drone with spinning rotors. Also used in Storm Drones. */
export function drawDrone(scene: Phaser.Scene, kind: DroneKind = 'normal') {
  const { hull, arms, eye, rotor } = DRONE_COLORS[kind]
  const drone = scene.add.graphics()
  // Drones that start a power-up glow.
  if (kind === 'electric' || kind === 'swarm') drone.fillStyle(hull[0], 0.22).fillCircle(0, -6, 62)
  drone.lineStyle(9, arms).lineBetween(-62, -26, 62, -26)
  drone.fillStyle(arms).fillRect(-66, -38, 8, 20).fillRect(58, -38, 8, 20)
  drone.fillLinearGradient(0, -30, 0, 32, hull).fillRoundedRect(-38, -30, 76, 58, 20)

  // Each kind has its own markings as well as its own color, for people who can't tell the colors apart.
  if (kind === 'racer') {
    drone.fillStyle(0xffffff).fillTriangle(-38, -8, -38, 12, -66, 22).fillTriangle(38, -8, 38, 12, 66, 22)
    drone.fillRect(-5, -30, 10, 58)
  }
  if (kind === 'electric') {
    drone.fillStyle(0x0b2f5c).fillCircle(0, 0, 25)
    drone.fillStyle(eye).fillPoints(toVectors([[5, -21], [-13, 4], [-2, 4], [-6, 21], [13, -5], [2, -5], [10, -21]]), true)
  } else if (kind === 'swarm') {
    // Three dots, for many drones.
    drone.fillStyle(0x123d1e).fillCircle(0, 0, 25)
    drone.fillStyle(eye).fillCircle(0, -10, 7).fillCircle(-10, 7, 7).fillCircle(10, 7, 7)
  } else {
    drone.fillStyle(0x14285a).fillCircle(0, 0, 18)
    drone.fillStyle(eye).fillCircle(0, 0, 10)
    drone.fillStyle(0xffffff, 0.8).fillCircle(-4, -4, 3)
  }

  const rotors = [-62, 62].map((x) => scene.add.ellipse(x, -42, 64, 9, rotor, 0.85))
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
