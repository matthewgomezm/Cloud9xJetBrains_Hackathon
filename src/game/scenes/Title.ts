import * as Phaser from 'phaser'
import { PAD_TOP, drawLaunchPad } from '../launchPad'
import { drawLogo } from '../logo'
import { prefersReducedMotion } from '../motion'
import { addMuteKey } from '../muteButton'
import { FIN_Y, Rocket } from '../rocket'
import { Sky } from '../sky'
import { play } from '../sounds'
import { startSpaceTrip } from '../spaceTrip'
import { addStaffShortcuts } from '../staff'
import { THEME, makeArcadeText } from '../theme'

/**
 * The landing page: a rocket launches, then the name and the "press to play" prompt appear.
 * If nobody presses anything, the background travels on into space.
 */
export class Title extends Phaser.Scene {
  private sky!: Sky
  private rocket?: Rocket
  private pad?: Phaser.GameObjects.Container
  private countdown?: Phaser.GameObjects.Text
  private phase!: 'launching' | 'revealing' | 'ready' | 'leaving'
  /** Cuts the engine sound short. */
  private quietEngine = () => {}
  private reduceMotion = prefersReducedMotion()

  constructor() {
    super('Title')
  }

  create() {
    this.phase = 'launching'
    this.sky = new Sky(this)
    addStaffShortcuts(this)
    addMuteKey(this)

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

  /** Counts down on the pad, then lifts off. */
  private launch() {
    this.pad = drawLaunchPad(this).setDepth(2)
    this.rocket = new Rocket(this, 640, PAD_TOP - FIN_Y)
    // The clouds wait above the screen, for the rocket to climb through.
    this.sky.clouds.setY(-880)

    this.countdown = makeArcadeText(this, 640, 170, '', 110, THEME.accent).setDepth(10)
    ;['3', '2', '1'].forEach((number, i) => this.duringLaunch(i * 600, () => this.showCount(number)))
    this.duringLaunch(1000, () => {
      this.rocket?.ignite()
      this.quietEngine = play('launch')
      this.cameras.main.shake(4200, 0.0025)
    })
    this.duringLaunch(1800, () => this.liftOff())
  }

  /** Runs `step` after `ms`, unless the player has skipped the launch by then. */
  private duringLaunch(ms: number, step: () => void) {
    this.time.delayedCall(ms, () => {
      if (this.phase === 'launching') step()
    })
  }

  private showCount(number: string) {
    this.countdown?.setText(number).setScale(1.5)
    play('count')
    this.tweens.add({ targets: this.countdown, scale: 1, duration: 250, ease: 'Back.easeOut' })
  }

  private liftOff() {
    this.countdown?.setText('')
    this.rocket?.liftOff()
    this.tweens.chain({
      targets: this.rocket?.body,
      tweens: [
        { y: 420, duration: 700, ease: 'Quad.easeIn' },
        { y: 300, duration: 1200, ease: 'Sine.easeOut' },
        { y: 325, duration: 500, ease: 'Sine.easeInOut' },
        { y: -400, duration: 750, ease: 'Cubic.easeIn' },
      ],
      onComplete: () => this.showTitle(),
    })
    // The ground drops away, then the clouds sweep down past the rocket.
    this.tweens.add({ targets: this.pad, y: 520, duration: 1500, delay: 400, ease: 'Cubic.easeIn' })
    this.tweens.add({ targets: this.sky.clouds, y: 0, duration: 1900, delay: 1200, ease: 'Sine.easeInOut' })
    this.tweens.chain({
      targets: this.sky,
      tweens: [
        { speed: 1, duration: 1500, delay: 400, ease: 'Sine.easeIn' },
        { speed: 2, duration: 1200, ease: 'Sine.easeInOut' },
      ],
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
    if (this.pad) {
      this.tweens.killTweensOf(this.pad)
      this.pad.setVisible(false)
      this.pad = undefined
    }
    this.quietEngine()
    play('title')
    this.countdown?.setVisible(false)
    this.countdown = undefined
    this.cameras.main.resetFX()
    this.tweens.killTweensOf(this.sky)
    this.tweens.add({ targets: this.sky, speed: this.reduceMotion ? 0 : 0.03, duration: 1200, ease: 'Cubic.easeOut' })

    this.tweens.killTweensOf(this.sky.clouds)
    this.tweens.add({ targets: this.sky.clouds, y: 0, duration: 900, ease: 'Cubic.easeOut' })

    this.dropInLogo()

    const prompt = makeArcadeText(this, 640, 670, 'Tap or press spacebar to play', 26)
      .setStroke('#050a1c', 6)
      .setAlpha(0)
      .setDepth(10)
    // One flash every 1.4 seconds: easy to notice, and slow enough to be safe for everyone.
    this.tweens.add({ targets: prompt, alpha: 1, duration: 700, delay: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })

    if (!this.reduceMotion) startSpaceTrip(this, this.sky)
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
    play('press')
    const { red, green, blue } = Phaser.Display.Color.HexStringToColor(THEME.sky)
    this.cameras.main.fadeOut(300, red, green, blue)
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('Menu'))
  }
}
