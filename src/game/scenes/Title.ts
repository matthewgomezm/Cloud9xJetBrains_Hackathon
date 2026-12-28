import * as Phaser from 'phaser'
import { drawLogo } from '../logo'
import { prefersReducedMotion } from '../motion'
import { Rocket } from '../rocket'
import { Sky } from '../sky'
import { addStaffShortcuts } from '../staff'
import { THEME, makeText } from '../theme'

/** The landing page: a rocket launches, then the name and the "press to play" prompt appear. */
export class Title extends Phaser.Scene {
  private sky!: Sky
  private rocket?: Rocket
  private phase!: 'launching' | 'revealing' | 'ready' | 'leaving'
  private reduceMotion = prefersReducedMotion()

  constructor() {
    super('Title')
  }

  create() {
    this.phase = 'launching'
    this.sky = new Sky(this)
    addStaffShortcuts(this)

    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.onPress, this)
    this.input.on(Phaser.Input.Events.POINTER_DOWN_OUTSIDE, this.onPress, this)
    this.input.keyboard?.on(Phaser.Input.Keyboard.Events.KEY_DOWN + 'SPACE', (event: KeyboardEvent) => {
      if (!event.repeat) this.onPress()
    })

    if (this.reduceMotion) this.showTitle()
    else this.launch()
  }

  update(_time: number, delta: number) {
    this.sky.update(delta)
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
      targets: this.sky,
      tweens: [
        { speed: 1, duration: 1600, ease: 'Sine.easeIn' },
        { speed: 2, duration: 1700, ease: 'Sine.easeInOut' },
      ],
    })
    // The clouds fall away below as the rocket climbs, and rise again under the title.
    this.tweens.add({ targets: this.sky.clouds, y: 260, duration: 1800, delay: 700, ease: 'Sine.easeIn' })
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
    this.tweens.killTweensOf(this.sky)
    this.tweens.add({ targets: this.sky, speed: this.reduceMotion ? 0 : 0.03, duration: 1200, ease: 'Cubic.easeOut' })

    this.tweens.killTweensOf(this.sky.clouds)
    this.tweens.add({ targets: this.sky.clouds, y: 0, duration: 900, ease: 'Cubic.easeOut' })

    this.dropInLogo()

    const prompt = makeText(this, 640, 670, 'Tap or press spacebar to play', 36).setAlpha(0).setDepth(10)
    // One flash every 1.4 seconds: easy to notice, and slow enough to be safe for everyone.
    this.tweens.add({ targets: prompt, alpha: 1, duration: 700, delay: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })
  }

  /** The letters pop in one after another, then float gently. */
  private dropInLogo() {
    const y = 300
    const letters = drawLogo(this, 640, y, 136)
    if (this.reduceMotion) return

    letters.forEach((letter, i) => {
      letter.setAlpha(0).setScale(0.2).setY(y - 160)
      this.tweens.add({ targets: letter, y, scale: 1, alpha: 1, duration: 600, delay: i * 70, ease: 'Back.easeOut' })
      this.tweens.add({
        targets: letter,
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
}
