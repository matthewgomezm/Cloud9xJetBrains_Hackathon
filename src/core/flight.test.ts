import { describe, expect, it } from 'vitest'
import { AREA, FLIGHT_KINDS, makeFlight } from './flight'

describe('makeFlight', () => {
  it.each(FLIGHT_KINDS.map((name, i) => [name, i] as const))('%s stays inside the play area', (_name, kind) => {
    for (let run = 0; run < 200; run++) {
      const flight = makeFlight(kind)
      for (let t = 0; t <= 1; t += 0.05) {
        const { x, y } = flight(t)
        expect(x).toBeGreaterThanOrEqual(AREA.left)
        expect(x).toBeLessThanOrEqual(AREA.right)
        expect(y).toBeGreaterThanOrEqual(AREA.top)
        expect(y).toBeLessThanOrEqual(AREA.bottom)
      }
    }
  })

  it('starts away from drones already on screen', () => {
    const busy = { x: 640, y: 330 }
    for (let run = 0; run < 200; run++) {
      const start = makeFlight(run % FLIGHT_KINDS.length, [busy])(0)
      expect(Math.hypot(start.x - busy.x, start.y - busy.y)).toBeGreaterThan(150)
    }
  })

  it('moves smoothly, with no jumps a player could not follow', () => {
    for (let run = 0; run < 200; run++) {
      const flight = makeFlight(run % FLIGHT_KINDS.length)
      for (let t = 0; t < 1; t += 0.01) {
        const [a, b] = [flight(t), flight(t + 0.01)]
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(40)
      }
    }
  })
})
