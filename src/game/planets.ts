import * as Phaser from 'phaser'
import { makePuffTexture } from './sparks'

type Look = {
  radius: number
  color: number
  /** Stripes, as [top, bottom, color], where -1 is the north pole and 1 is the south. */
  bands?: [number, number, number][]
  /** Round marks, as [x, y, size, color], in fractions of the radius. */
  spots?: [number, number, number, number][]
  ring?: number
  tilt?: number
}

/** Something to fly past. `reach` is how far it extends from its center. */
export type Sight = { body: Phaser.GameObjects.Graphics | Phaser.GameObjects.Container; reach: number }

const LOOKS: Look[] = [
  // Moon
  {
    radius: 62,
    color: 0xb9bfcc,
    spots: [[-0.35, -0.3, 0.22, 0x9097a8], [0.3, 0.05, 0.3, 0x9aa1b1], [-0.2, 0.45, 0.16, 0x9097a8], [0.35, -0.5, 0.12, 0x9097a8]],
  },
  // Ringed gold planet
  { radius: 78, color: 0xe8c27a, bands: [[-0.55, -0.3, 0xd6a95c], [0, 0.2, 0xf4dba4], [0.45, 0.65, 0xcf9f52]], ring: 0xf0d9a8, tilt: -18 },
  // Red planet
  {
    radius: 92,
    color: 0xd0603c,
    bands: [[-1, -0.86, 0xf7e4d8]],
    spots: [[0.2, -0.2, 0.32, 0xb54d2e], [-0.4, 0.25, 0.26, 0xb9532f], [0.35, 0.5, 0.18, 0xa8452a]],
  },
  // Striped giant
  {
    radius: 150,
    color: 0xe3b98e,
    bands: [[-0.75, -0.5, 0xb97f56], [-0.3, -0.08, 0xc98f63], [0.12, 0.3, 0xa96c48], [0.5, 0.72, 0xc28a60]],
    spots: [[0.35, 0.22, 0.17, 0xd4573a]],
    tilt: 8,
  },
  // Blue ice planet
  { radius: 96, color: 0x4f8dea, bands: [[-0.4, -0.25, 0x6fa8f5], [0.3, 0.42, 0x3c74cc]], tilt: 14 },
  // Violet ringed planet
  { radius: 70, color: 0x9a62d8, bands: [[-0.2, 0.05, 0xb584ea], [0.4, 0.6, 0x7d47bb]], ring: 0xcfa8ff, tilt: 24 },
]

/** Everything the title can fly past, in the order it first appears. */
export const SIGHTS: ((scene: Phaser.Scene) => Sight)[] = [
  (scene) => drawPlanet(scene, LOOKS[0]),
  (scene) => drawPlanet(scene, LOOKS[2]),
  drawNebula,
  (scene) => drawPlanet(scene, LOOKS[1]),
  (scene) => drawPlanet(scene, LOOKS[3]),
  drawGalaxy,
  (scene) => drawPlanet(scene, LOOKS[4]),
  (scene) => drawPlanet(scene, LOOKS[5]),
]

/** Our own planet, for the start of the trip. */
export function drawEarth(scene: Phaser.Scene) {
  const { body } = drawPlanet(scene, {
    radius: 350,
    color: 0x2f6fd0,
    bands: [[-1, -0.95, 0xf2f7ff]],
    spots: [
      [-0.28, -0.7, 0.18, 0x4fa35a], [-0.12, -0.6, 0.15, 0x4fa35a], [0.28, -0.72, 0.13, 0x5cb067], [0.42, -0.5, 0.2, 0x4fa35a],
      [-0.4, 0, 0.24, 0x5cb067], [-0.3, 0.25, 0.16, 0x4fa35a], [0.25, 0.1, 0.28, 0x4fa35a], [0.1, 0.6, 0.15, 0x5cb067],
    ],
  })
  return body
}

function drawPlanet(scene: Phaser.Scene, { radius, color, bands = [], spots = [], ring, tilt = 0 }: Look): Sight {
  const pen = scene.add.graphics().setAngle(tilt)
  // A faint glow around the edge.
  pen.fillStyle(color, 0.12).fillCircle(0, 0, radius * 1.08)
  if (ring) drawHalfRing(pen, radius, ring, 'back')

  pen.fillStyle(color).fillCircle(0, 0, radius)
  for (const [top, bottom, shade] of bands) pen.fillStyle(shade).fillPoints(bandOutline(radius, top, bottom), true)
  for (const [x, y, size, shade] of spots) {
    pen.fillStyle(shade).fillEllipse(x * radius, y * radius, size * radius * 2, size * radius * 1.5)
  }
  // Light from the upper left, fading into shadow on the far side.
  pen
    .fillRadialGradient(-radius * 0.4, -radius * 0.45, radius * 0.1, radius * 1.6, [
      { color: 0xffffff, alpha: 0.28 },
      { color: 0x000000, alpha: 0, offset: 0.4 },
      { color: 0x02040c, alpha: 0.85 },
    ])
    .fillCircle(0, 0, radius)

  if (ring) drawHalfRing(pen, radius, ring, 'front')
  return { body: pen, reach: radius * (ring ? 2.1 : 1.1) }
}

/** A stripe that follows the round edge of a planet. */
function bandOutline(radius: number, top: number, bottom: number) {
  const right = Array.from({ length: 13 }, (_, i) => {
    const y = top + ((bottom - top) * i) / 12
    return { x: Math.sqrt(Math.max(0, 1 - y * y)) * radius, y: y * radius }
  })
  const left = right.map(({ x, y }) => ({ x: -x, y })).reverse()
  return [...right, ...left].map(({ x, y }) => new Phaser.Math.Vector2(x, y))
}

/** Half of a ring. The back half is drawn before the planet, and the front half after it. */
function drawHalfRing(pen: Phaser.GameObjects.Graphics, radius: number, color: number, half: 'back' | 'front') {
  const start = half === 'front' ? 0 : Math.PI
  for (const [size, width, alpha] of [[1.5, 0.12, 0.8], [1.75, 0.18, 0.55], [1.98, 0.06, 0.7]]) {
    // An oval edge, squashed flat. Filling between two of them makes the band thinner where it
    // passes in front of and behind the planet, as a real ring looks.
    const edge = (r: number) =>
      Array.from({ length: 41 }, (_, i) => {
        const angle = start + (Math.PI * i) / 40
        return new Phaser.Math.Vector2(Math.cos(angle) * radius * r, Math.sin(angle) * radius * r * 0.28)
      })
    pen.fillStyle(color, alpha).fillPoints([...edge(size + width / 2), ...edge(size - width / 2).reverse()], true)
  }
}

/** A glowing cloud of gas. */
function drawNebula(scene: Phaser.Scene): Sight {
  const colors = Phaser.Utils.Array.GetRandom([
    [0xff5fa8, 0x8a5cff, 0x4cc9f0],
    [0x3ddc97, 0x4c8bf0, 0x8a5cff],
    [0xff8a5c, 0xff5f8f, 0x9a4cff],
  ])
  const puffs = Array.from({ length: 22 }, () => {
    const angle = Math.random() * Math.PI * 2
    const away = Math.random() * 170
    return scene.add
      .image(Math.cos(angle) * away * 1.3, Math.sin(angle) * away, makePuffTexture(scene))
      .setScale(Phaser.Math.FloatBetween(2, 5))
      .setTint(Phaser.Utils.Array.GetRandom(colors))
      .setAlpha(Phaser.Math.FloatBetween(0.1, 0.24))
      .setBlendMode(Phaser.BlendModes.ADD)
  })
  return { body: scene.add.container(0, 0, puffs), reach: 330 }
}

/** A spiral of tiny stars around a bright center. */
function drawGalaxy(scene: Phaser.Scene): Sight {
  const pen = scene.add.graphics()
  pen.fillRadialGradient(0, 0, 0, 60, [{ color: 0xfff3d0, alpha: 0.9 }, { color: 0xc9a8ff, alpha: 0 }]).fillCircle(0, 0, 60)
  for (let i = 0; i < 320; i++) {
    const along = Math.random()
    const arm = i % 2 === 0 ? 0 : Math.PI
    const angle = arm + along * 5 + Phaser.Math.FloatBetween(-0.3, 0.3)
    const away = 15 + along * 125
    const color = along < 0.35 ? 0xfff3d0 : Phaser.Utils.Array.GetRandom([0xbfd4ff, 0xc9a8ff, 0xffffff])
    pen.fillStyle(color, 0.9 - along * 0.5).fillCircle(Math.cos(angle) * away, Math.sin(angle) * away, Phaser.Math.FloatBetween(0.8, 2.2))
  }
  scene.tweens.add({ targets: pen, angle: 360, duration: 60_000, repeat: -1 })
  // Tipped over, so we see it at a slant.
  return { body: scene.add.container(0, 0, [pen]).setScale(1, 0.6), reach: 150 }
}
