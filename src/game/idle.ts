import * as Phaser from 'phaser'

/** Goes back to `target` on Escape, or after `ms` without input. */
export function watchIdle(scene: Phaser.Scene, target = 'Menu', ms = 30000): void {
  const goBack = () => scene.scene.start(target)
  let timer = window.setTimeout(goBack, ms)

  const reset = () => {
    window.clearTimeout(timer)
    timer = window.setTimeout(goBack, ms)
  }
  const onKey = (e: KeyboardEvent) => (e.key === 'Escape' ? goBack() : reset())
  const pointerEvents = ['pointerdown', 'pointermove'] as const

  window.addEventListener('keydown', onKey)
  pointerEvents.forEach((name) => window.addEventListener(name, reset))

  // Phaser reuses scene objects, so listeners must be removed when the scene closes.
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    window.clearTimeout(timer)
    window.removeEventListener('keydown', onKey)
    pointerEvents.forEach((name) => window.removeEventListener(name, reset))
  })
}

/** Drops the game if the player switches tabs, since its timing can no longer be trusted. */
export function abandonWhenHidden(scene: Phaser.Scene): void {
  const goToMenu = () => scene.scene.start('Menu')
  scene.game.events.once(Phaser.Core.Events.HIDDEN, goToMenu)
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.game.events.off(Phaser.Core.Events.HIDDEN, goToMenu))
}
