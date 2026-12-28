import * as Phaser from 'phaser'
import { clearScores, loadScores, toCsv } from '../core/scores'
import { store } from './store'

/** Hidden shortcuts for booth staff: Ctrl+Shift+E downloads scores, Ctrl+Shift+Backspace clears them. */
export function addStaffShortcuts(scene: Phaser.Scene): void {
  scene.input.keyboard?.on(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, (event: KeyboardEvent) => {
    if (!event.ctrlKey || !event.shiftKey) return

    if (event.code === 'KeyE') {
      event.preventDefault()
      download('sky-arcade-scores.csv', toCsv(loadScores(store)))
    } else if (event.code === 'Backspace') {
      event.preventDefault()
      if (window.confirm('Delete every score on this computer? This cannot be undone.')) {
        clearScores(store)
        scene.scene.restart()
      }
    }
  })
}

function download(name: string, text: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }))
  link.download = name
  link.click()
  // Freed later, because Safari may still be reading the file.
  setTimeout(() => URL.revokeObjectURL(link.href), 60000)
}
