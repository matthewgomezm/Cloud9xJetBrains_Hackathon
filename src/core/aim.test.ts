import { describe, expect, it } from 'vitest'
import { AimRun } from './aim'

describe('AimRun', () => {
  it('rewards streaks, then scales by accuracy', () => {
    const run = new AimRun()
    for (let i = 0; i < 5; i++) run.hit(300)
    run.miss()
    expect(run.streak).toBe(0)
    expect(run.bestStreak).toBe(5)
    expect(run.accuracy).toBeCloseTo(5 / 6)
    expect(run.score).toBe(500) // (4 x 100 + 200) x 5/6
  })

  it('tops out at 4 times', () => {
    const run = new AimRun()
    for (let i = 0; i < 40; i++) run.hit(300)
    expect(run.multiplier).toBe(4)
  })

  it('returns what each hit was worth', () => {
    const run = new AimRun()
    expect([1, 2, 3, 4, 5].map(() => run.hit(300))).toEqual([100, 100, 100, 100, 200])
  })

  it('resets the streak when a drone escapes, without hurting accuracy', () => {
    const run = new AimRun()
    run.hit(300)
    run.expire()
    expect(run.streak).toBe(0)
    expect(run.accuracy).toBe(1)
  })

  it('makes drones smaller and quicker as the streak grows, down to a limit', () => {
    const run = new AimRun()
    expect([run.targetRadius, run.targetLifeMs]).toEqual([48, 2200])
    for (let i = 0; i < 10; i++) run.hit(300)
    expect([run.targetRadius, run.targetLifeMs]).toEqual([38, 1700])
    for (let i = 0; i < 90; i++) run.hit(300)
    expect([run.targetRadius, run.targetLifeMs]).toEqual([26, 1000])
  })

  it('has zeros, not errors, for a run with no clicks', () => {
    const run = new AimRun()
    expect([run.hits, run.accuracy, run.avgMs, run.score]).toEqual([0, 0, 0, 0])
  })

  it('averages the time per hit', () => {
    const run = new AimRun()
    run.hit(200)
    run.hit(301)
    expect(run.avgMs).toBe(251)
  })
})
