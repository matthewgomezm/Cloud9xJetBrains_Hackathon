import { describe, expect, it } from 'vitest'
import { distanceToBolt, makeBolt, pickDifferent } from './bolt'

describe('makeBolt', () => {
  const from = { x: 0, y: 200 }
  const to = { x: 80, y: 600 }

  it('runs exactly from the cloud to the ground', () => {
    const [main] = makeBolt(from, to)
    expect(main[0]).toEqual(from)
    expect(main[main.length - 1]).toEqual(to)
  })

  it('always heads downward and stays near its path', () => {
    for (let i = 0; i < 200; i++) {
      const [main] = makeBolt(from, to)
      main.slice(1).forEach((p, j) => expect(p.y).toBeGreaterThan(main[j].y))
      main.forEach((p) => expect(Math.abs(p.x)).toBeLessThan(300))
    }
  })

  it('grows 1 to 4 branches that start on the main bolt', () => {
    for (let i = 0; i < 200; i++) {
      const [main, ...branches] = makeBolt(from, to)
      expect(branches.length).toBeGreaterThanOrEqual(1)
      expect(branches.length).toBeLessThanOrEqual(4)
      branches.forEach((b) => expect(main).toContainEqual(b[0]))
    }
  })

  it('looks different each time', () => {
    expect(makeBolt(from, to)).not.toEqual(makeBolt(from, to))
  })
})

describe('pickDifferent', () => {
  it('never picks the same one twice in a row, and reaches all the others', () => {
    const seen = new Set<number>()
    for (let i = 0; i < 300; i++) seen.add(pickDifferent(4, 2))
    expect([...seen].sort()).toEqual([0, 1, 3])
  })

  it('can pick anything the first time', () => {
    expect(pickDifferent(4, -1, () => 0)).toBe(0)
    expect(pickDifferent(4, -1, () => 0.999)).toBe(3)
  })
})

describe('distanceToBolt', () => {
  const bolt = [
    [{ x: 0, y: 0 }, { x: 0, y: 100 }],
    [{ x: 0, y: 50 }, { x: 80, y: 50 }],
  ]

  it('is 0 on the bolt and on its branches', () => {
    expect(distanceToBolt({ x: 0, y: 30 }, bolt)).toBe(0)
    expect(distanceToBolt({ x: 60, y: 50 }, bolt)).toBe(0)
  })

  it('measures to the nearest part, not just the corners', () => {
    expect(distanceToBolt({ x: -20, y: 25 }, bolt)).toBe(20)
    expect(distanceToBolt({ x: 3, y: 104 }, bolt)).toBe(5)
  })
})
