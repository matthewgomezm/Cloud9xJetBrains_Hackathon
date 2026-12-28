import * as Phaser from 'phaser'
import { pickDifferent } from '../core/bolt'
import { SIGHTS, drawEarth } from './planets'
import type { Sky } from './sky'

const DEPTH = 1
/** How long each sight takes to drift from the top of the screen to the bottom. */
const PASS_MS = 17_000

/**
 * An endless trip into space, for when nobody has pressed anything on the title.
 * The clouds sink, Earth shrinks away below, and then planets and other sights drift past.
 */
export function startSpaceTrip(scene: Phaser.Scene, sky: Sky): void {
  scene.time.delayedCall(4000, () => {
    scene.tweens.add({ targets: sky.clouds, y: 340, duration: 7000, ease: 'Sine.easeInOut' })
    scene.tweens.add({ targets: sky.deepSpace, alpha: 1, duration: 14_000 })
    scene.tweens.add({ targets: sky, speed: 0.14, duration: 14_000, ease: 'Sine.easeInOut' })
    leaveEarth(scene)
    scene.time.delayedCall(10_000, () => showNextSight(scene, 0))
    scene.time.delayedCall(18_000, () => showComet(scene))
  })
}

/** Earth fills the bottom of the screen, then shrinks into the distance. */
function leaveEarth(scene: Phaser.Scene) {
  const earth = drawEarth(scene).setPosition(640, 1520).setScale(2).setDepth(DEPTH)
  scene.tweens.chain({
    targets: earth,
    tweens: [
      { y: 1230, duration: 5000, ease: 'Sine.easeInOut' },
      { x: 960, y: 560, scale: 0.2, duration: 9000, ease: 'Sine.easeInOut' },
      { y: 820, scale: 0.15, duration: 7000, ease: 'Sine.easeIn' },
    ],
    onComplete: () => earth.destroy(),
  })
}

/** Sends one sight past, then plans the next. `count` is how many have gone by. */
function showNextSight(scene: Phaser.Scene, count: number, last = -1) {
  // Everything appears once in order. After that, the order is random.
  const index = count < SIGHTS.length ? count : pickDifferent(SIGHTS.length, last)
  const { body, reach } = SIGHTS[index](scene)

  // Take turns on the left and right, which keeps the name in the middle easy to read.
  const x = count % 2 === 0 ? Phaser.Math.Between(110, 300) : Phaser.Math.Between(980, 1170)
  body.setPosition(x, -reach).setDepth(DEPTH)
  scene.tweens.add({ targets: body, y: 720 + reach, duration: PASS_MS, onComplete: () => body.destroy() })

  scene.time.delayedCall(Phaser.Math.Between(6000, 8000), () => showNextSight(scene, count + 1, index))
}

/** A comet streaks across now and then. */
function showComet(scene: Phaser.Scene) {
  const comet = scene.add.graphics().setDepth(DEPTH)
  comet.fillLinearGradient(-190, 0, 0, 0, [{ color: 0x9be7ff, alpha: 0 }, { color: 0xffffff, alpha: 0.9 }])
  comet.fillTriangle(-190, 0, 0, -5, 0, 5)
  comet.fillStyle(0xffffff).fillCircle(0, 0, 5)

  const fromLeft = Math.random() < 0.5
  const start = { x: fromLeft ? -50 : 1330, y: Phaser.Math.Between(-40, 200) }
  const end = { x: fromLeft ? 1500 : -220, y: start.y + Phaser.Math.Between(250, 450) }
  comet.setPosition(start.x, start.y).setRotation(Phaser.Math.Angle.Between(start.x, start.y, end.x, end.y))
  scene.tweens.add({ targets: comet, ...end, duration: 1800, onComplete: () => comet.destroy() })

  scene.time.delayedCall(Phaser.Math.Between(9000, 16_000), () => showComet(scene))
}
