import { describe, expect, it } from 'vitest'
import { ReactionRun, StrikeClock } from './reaction'

describe('StrikeClock', () => {
  it('keeps every wait between 0.7 and 5.5 seconds', () => {
    const clock = new StrikeClock()
    for (let i = 0; i < 500; i++) {
      const ms = clock.next()
      expect(ms).toBeGreaterThanOrEqual(700)
      expect(ms).toBeLessThanOrEqual(5500)
    }
  })

  it('never gives two waits of the same kind in a row', () => {
    const kind = (ms: number) => (ms < 1500 ? 'quick' : ms < 3200 ? 'medium' : 'long')
    const clock = new StrikeClock()
    let last = ''
    const seen = new Set<string>()
    for (let i = 0; i < 500; i++) {
      const now = kind(clock.next())
      expect(now).not.toBe(last)
      seen.add((last = now))
    }
    expect(seen.size).toBe(3)
  })
})

describe('ReactionRun', () => {
  it('does not count a click before the strike', () => {
    const run = new ReactionRun()
    expect(run.click(10)).toBe('early')
    expect(run.times).toEqual([])
  })

  it('averages 5 rounds', () => {
    const run = new ReactionRun()
    for (const ms of [200, 210, 220, 230, 240]) {
      run.strike(1000)
      expect(run.click(1000 + ms)).toBe('hit')
    }
    expect(run.done).toBe(true)
    expect(run.averageMs).toBe(220)
  })

  it('treats an impossibly fast click as a guess', () => {
    const run = new ReactionRun()
    run.strike(1000)
    expect(run.click(1079)).toBe('early')
    run.strike(2000)
    expect(run.click(2080)).toBe('hit')
  })

  it('counts only one click per strike', () => {
    const run = new ReactionRun()
    run.strike(1000)
    run.click(1200)
    expect(run.click(1210)).toBe('early')
    expect(run.times).toEqual([200])
  })

  it('ignores clicks after the last round', () => {
    const run = new ReactionRun()
    for (let i = 0; i < 5; i++) {
      run.strike(0)
      run.click(200)
    }
    expect(run.click(999)).toBe('ignored')
    expect(run.averageMs).toBe(200)
  })

  it('has an average of 0 before any round', () => {
    expect(new ReactionRun().averageMs).toBe(0)
  })
})
