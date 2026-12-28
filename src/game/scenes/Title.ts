import * as Phaser from 'phaser'
import { drawCloud } from '../clouds'
import { Rocket } from '../rocket'
import { addStaffShortcuts } from '../staff'
import { THEME, makeText } from '../theme'

type Star = { dot: Phaser.GameObjects.Rectangle; depth: number }

/** The landing page: a rocket launches, then the name and the "press to play" prompt appear. */
export class Title extends Phaser.Scene {
  private stars: Star[] = []
  private clouds!: Phaser.GameObjects.Container
  /** How fast the stars rush past: 0 is still, 1 is climbing. In an object so tweens can change it. */
  private climb = { speed: 0 }
  private rocket?: Rocket
  private phase!: 'launching' | 'revealing' | 'ready' | 'leaving'
  private reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  constructor() {
    super('Title')
  }

  create() {
    this.phase = 'launching'
    this.climb.speed = 0
    this.drawSky()
    addStaffShortcuts(this)

    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.onPress, this)
    this.input.on(Phaser.Input.Events.POINTER_DOWN_OUTSIDE, this.onPress, this)
    this.input.keyboard?.on(Phaser.Input.Keyboard.Events.KEY_DOWN + 'SPACE', (event: KeyboardEvent) => {
      if (!event.repeat) this.onPress()
    })

    if (this.reduceMotion) this.showTitle()
    else this.launch()
  }

  /** Runs every frame. Nearer stars fall faster, which makes the rocket seem to climb. */
  update(_time: number, delta: number) {
    for (const { dot, depth } of this.stars) {
      dot.y += this.climb.speed * depth * 900 * (delta / 1000)
      dot.scaleY = 1 + this.climb.speed * depth * 14
      if (dot.y > 740) dot.setPosition(Phaser.Math.Between(0, 1280), -20)
    }
  }

  /** The first press skips the launch, and the next one starts. */
  private onPress() {
    if (this.phase === 'launching') this.showTitle()
    else if (this.phase === 'ready') this.leave()
  }

  private launch() {
    this.rocket = new Rocket(this, 640, 860)
    this.cameras.main.shake(2600, 0.0025)
    this.tweens.chain({
      targets: this.climb,
      tweens: [
        { speed: 1, duration: 1600, ease: 'Sine.easeIn' },
        { speed: 2, duration: 1700, ease: 'Sine.easeInOut' },
      ],
    })
    // The clouds fall away below as the rocket climbs, and rise again under the title.
    this.tweens.add({ targets: this.clouds, y: 260, duration: 1800, delay: 700, ease: 'Sine.easeIn' })
    this.tweens.chain({
      targets: this.rocket.body,
      tweens: [
        { y: 300, duration: 1600, ease: 'Cubic.easeOut' },
        { y: 330, duration: 700, ease: 'Sine.easeInOut' },
        { y: -350, duration: 800, ease: 'Cubic.easeIn' },
      ],
      onComplete: () => this.showTitle(),
    })
  }

  private showTitle() {
    if (this.phase !== 'launching') return
    // Presses are ignored briefly, so a double tap doesn't rush past the name.
    this.phase = 'revealing'
    this.time.delayedCall(800, () => (this.phase = 'ready'))

    if (this.rocket) {
      this.tweens.killTweensOf(this.rocket.body)
      this.rocket.stop()
      this.rocket = undefined
    }
    this.cameras.main.resetFX()
    this.tweens.killTweensOf(this.climb)
    this.tweens.add({ targets: this.climb, speed: this.reduceMotion ? 0 : 0.03, duration: 1200, ease: 'Cubic.easeOut' })

    this.tweens.killTweensOf(this.clouds)
    this.tweens.add({ targets: this.clouds, y: 0, duration: 900, ease: 'Cubic.easeOut' })

    this.dropInLetters('SKY ARCADE', 640, 300)

    const prompt = makeText(this, 640, 670, 'Tap or press spacebar to play', 36).setAlpha(0).setDepth(10)
    // One flash every 1.4 seconds: easy to notice, and slow enough to be safe for everyone.
    this.tweens.add({ targets: prompt, alpha: 1, duration: 700, delay: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })
  }

  /** Each letter is its own Text object, so they can pop in one after another and then float. */
  private dropInLetters(name: string, centerX: number, y: number) {
    const letters = name.split('').map((letter) => makeTitleLetter(this, letter))
    const total = letters.reduce((sum, { width }) => sum + width, 0)

    let x = centerX - total / 2
    letters.forEach(({ text, width }, i) => {
      text.setPosition(x + width / 2, y)
      x += width
      if (this.reduceMotion) return

      text.setAlpha(0).setScale(0.2).setY(y - 160)
      this.tweens.add({ targets: text, y, scale: 1, alpha: 1, duration: 600, delay: i * 70, ease: 'Back.easeOut' })
      this.tweens.add({
        targets: text,
        y: y - 10,
        duration: 1400,
        delay: 1500 + i * 110,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      })
    })
  }

  private leave() {
    this.phase = 'leaving'
    const { red, green, blue } = Phaser.Display.Color.HexStringToColor(THEME.sky)
    this.cameras.main.fadeOut(300, red, green, blue)
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('Menu'))
  }

  private drawSky() {
    this.add
      .graphics()
      .fillLinearGradient(0, 0, 0, 720, [0x050a1c, 0x0b1630, 0x2a3f7a])
      .fillRect(-20, -20, 1320, 760)

    this.stars = Array.from({ length: 110 }, () => {
      const depth = Phaser.Math.FloatBetween(0.15, 1)
      const dot = this.add
        .rectangle(Phaser.Math.Between(0, 1280), Phaser.Math.Between(-20, 740), 3 * depth + 1, 3 * depth + 1, 0xffffff)
        .setAlpha(0.25 + depth * 0.6)
      return { dot, depth }
    })

    // A bank of clouds along the bottom, in front of the rocket as it lifts off.
    const bank = [40, 330, 640, 950, 1240].map((x, i) => drawCloud(this, x, 690 + (i % 2) * 25, 1.15))
    this.clouds = this.add.container(0, 0, bank).setDepth(5)
  }
}

function makeTitleLetter(scene: Phaser.Scene, letter: string) {
  const text = scene.add
    .text(0, 0, letter, {
      fontFamily: THEME.font,
      fontSize: '136px',
      fontStyle: '900',
      stroke: '#14285a',
      strokeThickness: 14,
      padding: { x: 14, y: 14 },
      shadow: { offsetX: 0, offsetY: 8, color: '#050a1c', blur: 10, stroke: true, fill: true },
    })
    .setOrigin(0.5)
    .setDepth(10)

  const gold = text.context.createLinearGradient(0, 0, 0, text.height)
  gold.addColorStop(0.2, '#ffffff')
  gold.addColorStop(0.55, '#ffe066')
  gold.addColorStop(0.85, '#ff9f1c')
  text.setFill(gold)

  // The width without the padding and outline, so letters sit side by side.
  return { text, width: letter === ' ' ? 50 : text.width - 34 }
}
