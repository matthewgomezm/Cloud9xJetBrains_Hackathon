import * as Phaser from 'phaser'

/** Where the top of the pad is, which is where the rocket's fins rest. */
export const PAD_TOP = 616

/** The ground, launch pad and tower the rocket lifts off from. */
export function drawLaunchPad(scene: Phaser.Scene): Phaser.GameObjects.Container {
  const lights = scene.add.graphics()
  lights.fillLinearGradient(0, 650, 0, 250, [{ color: 0xbfe9ff, alpha: 0.16 }, { color: 0xbfe9ff, alpha: 0 }])
  lights.fillTriangle(250, 650, 560, 250, 720, 250)
  lights.fillTriangle(1030, 650, 560, 250, 720, 250)

  const ground = scene.add.graphics()
  ground.fillStyle(0x0d1838).fillEllipse(640, 730, 1700, 210)
  ground.fillStyle(0x070e20).fillEllipse(640, 770, 1900, 230)
  // The platform, with a striped edge.
  ground.fillStyle(0x5b6b8f).fillRoundedRect(500, PAD_TOP, 280, 34, 6)
  ground.fillStyle(0x39456a).fillRect(530, PAD_TOP + 34, 220, 26)
  for (let x = 508; x < 770; x += 32) ground.fillStyle(0xffc233).fillRect(x, PAD_TOP + 6, 16, 7)
  for (const x of [250, 1030]) ground.fillStyle(0x5b6b8f).fillRect(x - 12, 640, 24, 16)

  const tower = scene.add.graphics()
  tower.lineStyle(5, 0x5b6b8f)
  tower.lineBetween(420, PAD_TOP + 30, 420, 300).lineBetween(480, PAD_TOP + 30, 480, 300).lineBetween(420, 300, 480, 300)
  tower.lineStyle(3, 0x5b6b8f)
  for (let y = 300; y < PAD_TOP; y += 45) {
    tower.lineBetween(420, y, 480, y + 45).lineBetween(480, y, 420, y + 45).lineBetween(420, y + 45, 480, y + 45)
  }
  // The arm that reaches the rocket.
  tower.lineStyle(8, 0x5b6b8f).lineBetween(480, 430, 575, 430)

  const beacon = scene.add.circle(450, 288, 7, 0xff5d5d)
  scene.tweens.add({ targets: beacon, alpha: 0.2, duration: 600, yoyo: true, repeat: -1 })

  return scene.add.container(0, 0, [lights, tower, ground, beacon])
}
