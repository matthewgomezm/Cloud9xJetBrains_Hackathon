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
  await openScreen(page, 'Initials', { game: 'lightning', score: 250, stats: [] })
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
  await openScreen(page, 'Initials', { game: 'lightning', score: 250, stats: [] })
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

test('Storm Surge zaps every drone, and a click where one was zapped is not a miss', async ({ page }) => {
  await openScreen(page, 'Drones')
  await expect(async () => {
    await page.mouse.click(640, 300)
    expect(await page.evaluate(() => (window.game!.scene.getScene('Drones') as any).phase)).toBe('playing')
  }).toPass({ timeout: SLOW })
  await page.evaluate(() => (window.game!.scene.getScene('Drones') as any).surge.start())

  // Hit one drone while others are around, then click where another one was.
  const hitThenClickZapped = () =>
    page.evaluate(() => {
      const scene = window.game!.scene.getScene('Drones') as any
      const [first, second] = scene.drones
      if (!second) return null
      const canvas = document.querySelector('canvas')!
      const box = canvas.getBoundingClientRect()
      for (const { x, y } of [first.body, second.body].map(({ x, y }) => ({ x, y }))) {
        const at = { clientX: box.left + (x * box.width) / 1280, clientY: box.top + (y * box.height) / 720 }
        canvas.dispatchEvent(new MouseEvent('mousedown', { ...at, button: 0, buttons: 1, bubbles: true }))
        canvas.dispatchEvent(new MouseEvent('mouseup', { ...at, button: 0, bubbles: true }))
      }
      return { dronesLeft: scene.drones.length, hits: scene.run.hits, misses: scene.run.misses }
    })
  let result: Awaited<ReturnType<typeof hitThenClickZapped>> = null
  await expect.poll(async () => (result = await hitThenClickZapped()), { timeout: SLOW }).not.toBeNull()
  expect(result).toEqual({ dronesLeft: 0, hits: 1, misses: 0 })
})

test('every sound can be heard, none is too loud, and all of them end', async ({ page }) => {
  const sounds = await page.evaluate(async () => {
    const path = '/src/game/sounds.ts'
    const { SOUNDS, loudness } = await import(path)
    const names = Object.keys(SOUNDS)
    return Promise.all(names.map(async (name) => ({ name, ...(await loudness(name)) })))
  })
  for (const { name, peak, atEnd } of sounds) {
    expect(peak, `${name} is loud enough`).toBeGreaterThan(0.05)
    expect(peak, `${name} is not too loud`).toBeLessThan(0.95)
    expect(atEnd, `${name} ends`).toBeLessThan(0.001)
  }
})

test('M on the menu turns sound off, and it stays off after a reload', async ({ page }) => {
  await openScreen(page, 'Menu')
  await expectScreen(page, 'Menu')
  await page.keyboard.press('m')
  const muted = () => page.evaluate(() => localStorage.getItem('skyarcade.muted'))
  await expect.poll(muted).toBe('yes')

  await page.reload()
  await expectScreen(page, 'Title')
  await page.keyboard.press('m')
  await expect.poll(muted).toBe('no')
})

test('M silences sound that is already playing, and the first press cannot be Escape', async ({ page }) => {
  // Keep hold of the audio the game makes, so the test can look at it.
  await page.addInitScript(() => {
    const Original = window.AudioContext
    window.AudioContext = class extends Original {
      constructor() {
        super()
        ;(window as any).audio = this
      }
    }
    const connect = AudioNode.prototype.connect as any
    AudioNode.prototype.connect = function (this: AudioNode, to: any, ...rest: any[]) {
      if (this instanceof GainNode && to instanceof DynamicsCompressorNode) (window as any).speakers = this
      return connect.call(this, to, ...rest)
    } as any
  })
  await page.reload()
  await expectScreen(page, 'Title')
  await page.keyboard.press('Escape')
  expect(await page.evaluate(() => !!(window as any).audio)).toBe(false)

  await openScreen(page, 'Lightning')
  await expectScreen(page, 'Lightning')
  await page.mouse.click(5, 5)
  const volume = () => page.evaluate(() => (window as any).speakers.gain.value as number)
  expect(await volume()).toBeGreaterThan(0.5)
  await page.keyboard.press('m')
  await expect.poll(volume, { timeout: SLOW }).toBeLessThan(0.01)
})
