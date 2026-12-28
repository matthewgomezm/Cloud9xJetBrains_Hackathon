import { describe, expect, it } from 'vitest'
import { AimRun, DroneSchedule } from './aim'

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

describe('special drones', () => {
  it('multiplies the points for a drone that is worth more', () => {
    const run = new AimRun()
    expect(run.hit(300, 3)).toBe(300)
    for (let i = 0; i < 3; i++) run.hit(300)
    expect(run.hit(300, 3)).toBe(600) // 5th in a row, so 2 x 300
  })

  it('gives points for drones caught by lightning, but no streak or accuracy', () => {
    const run = new AimRun()
    run.hit(300)
    run.miss()
    expect(run.zap(3)).toBe(300)
    expect([run.hits, run.streak, run.accuracy]).toEqual([1, 0, 0.5])
    expect(run.score).toBe(200) // (100 + 300) x 1/2
  })
})

describe('DroneSchedule', () => {
  it('makes every 4th drone a racer', () => {
    const schedule = new DroneSchedule()
    const kinds = Array.from({ length: 8 }, () => schedule.next(0))
    expect(kinds).toEqual(['normal', 'normal', 'normal', 'racer', 'normal', 'normal', 'normal', 'racer'])
  })

  it('takes turns between electric and swarm drones, at fixed times', () => {
    const schedule = new DroneSchedule()
    const sent: [number, string][] = []
    for (let ms = 0; ms < 30_000; ms += 500) {
      const kind = schedule.next(ms)
      if (kind === 'electric' || kind === 'swarm') sent.push([ms, kind])
    }
    expect(sent).toEqual([[7000, 'electric'], [12_500, 'swarm'], [18_000, 'electric'], [23_500, 'swarm']])
  })
})
