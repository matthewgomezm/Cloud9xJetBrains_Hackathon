import { type Page, expect, test } from '@playwright/test'

// GitHub's machines have no graphics card and draw only a few frames a second. The game's clock
// slows down with them, so the title can take far longer there than on a real computer.
const SLOW = 60_000

function currentScreen(page: Page) {
  return page.evaluate(() => window.game?.scene.getScenes(true)[0]?.scene.key)
}

async function expectScreen(page: Page, name: string) {
  await expect.poll(() => currentScreen(page), { timeout: SLOW }).toBe(name)
}

/** Jumps straight to a screen, so a test doesn't have to play a whole game first. */
function openScreen(page: Page, name: string, data?: object) {
  return page.evaluate(
    ([name, data]) => {
      const { scene } = window.game!
      scene.getScenes(true).forEach((open) => scene.stop(open))
      scene.start(name as string, data as object)
    },
    [name, data] as const,
  )
}

// Any error in the browser fails the test, even if the screens still look right.
let errors: string[]
test.beforeEach(async ({ page }) => {
  errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  await expectScreen(page, 'Title')
})
test.afterEach(() => expect(errors).toEqual([]))

test('the title leads to the menu, and the menu to Lightning Strike and back', async ({ page }) => {
  // The first press skips the launch. Keep pressing until the title lets us through.
  await expect(async () => {
    await page.keyboard.press('Space')
    expect(await currentScreen(page)).toBe('Menu')
  }).toPass({ timeout: SLOW })

  await page.mouse.click(400, 420)
  await expectScreen(page, 'Lightning')

  await page.keyboard.press('Escape')
  await expectScreen(page, 'Menu')
})

test('a saved score shows the top 10 and survives a reload', async ({ page }) => {
  await openScreen(page, 'Initials', { game: 'lightning', score: 250, headline: '', lines: [] })
  await expectScreen(page, 'Initials')

  await page.keyboard.type('mg7')
  await page.keyboard.press('Enter')
  await expectScreen(page, 'TopScores')

  await page.reload()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('skyarcade.scores.v1') ?? '[]'))
  expect(saved).toHaveLength(1)
  expect(saved[0]).toMatchObject({ game: 'lightning', initials: 'MG7', score: 250 })
})

test('leaving the initials screen saves nothing', async ({ page }) => {
  await openScreen(page, 'Initials', { game: 'lightning', score: 250, headline: '', lines: [] })
  await expectScreen(page, 'Initials')

  await page.keyboard.type('mg7')
  await page.keyboard.press('Escape')
  await expectScreen(page, 'Menu')
  expect(await page.evaluate(() => localStorage.getItem('skyarcade.scores.v1'))).toBeNull()
})

test('Storm Drones counts hits on a drone and misses beside it', async ({ page }) => {
  await openScreen(page, 'Drones')
  await expectScreen(page, 'Drones')
  // The first moments ignore clicks, so click until the game starts.
  await expect(async () => {
    await page.mouse.click(640, 300)
    expect(await page.evaluate(() => (window.game!.scene.getScene('Drones') as any).phase)).toBe('playing')
  }).toPass({ timeout: SLOW })

  // Find a drone and click it in one step, so it can't fly off in between.
  const clickNearDrone = (offsetY: number) =>
    page.evaluate((offsetY) => {
      const [drone] = (window.game!.scene.getScene('Drones') as any).drones
      if (!drone) return false
      const canvas = document.querySelector('canvas')!
      const box = canvas.getBoundingClientRect()
      const clientX = box.left + (drone.body.x * box.width) / 1280
      const clientY = box.top + ((drone.body.y + offsetY) * box.height) / 720
      canvas.dispatchEvent(new MouseEvent('mousedown', { clientX, clientY, button: 0, buttons: 1, bubbles: true }))
      canvas.dispatchEvent(new MouseEvent('mouseup', { clientX, clientY, button: 0, bubbles: true }))
      return true
    }, offsetY)
  const counts = () =>
    page.evaluate(() => {
      const { hits, misses } = (window.game!.scene.getScene('Drones') as any).run
      return { hits, misses }
    })

  await expect.poll(() => clickNearDrone(100), { timeout: SLOW }).toBe(true)
  expect(await counts()).toEqual({ hits: 0, misses: 1 })
  await expect.poll(() => clickNearDrone(0), { timeout: SLOW }).toBe(true)
  expect(await counts()).toEqual({ hits: 1, misses: 1 })
})
