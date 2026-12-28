import { beforeEach, describe, expect, it } from 'vitest'
import { type Score, type Store, addScore, cleanInitials, clearScores, loadScores, placeToday, toCsv, topToday } from './scores'

const now = new Date(2026, 11, 30, 12)

function score(changes: Partial<Score>): Score {
  return { id: 'x', game: 'lightning', initials: 'MG7', score: 300, createdAt: now.getTime(), ...changes }
}

function memoryStore(): Store {
  const data = new Map<string, string>()
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  }
}

describe('cleanInitials', () => {
  it('keeps up to 3 letters or digits, in capitals', () => {
    expect(cleanInitials(' mg7x ')).toBe('MG7')
    expect(cleanInitials('a')).toBe('A')
  })
  it('rejects input with nothing usable', () => {
    expect(cleanInitials('!! ')).toBeNull()
    expect(cleanInitials('')).toBeNull()
  })
})

describe('saving', () => {
  let store: Store
  beforeEach(() => {
    store = memoryStore()
  })

  it('keeps every score that is added', () => {
    expect(addScore(store, score({ id: 'a' }))).toBe(true)
    expect(addScore(store, score({ id: 'b' }))).toBe(true)
    expect(loadScores(store).map((s) => s.id)).toEqual(['a', 'b'])
  })

  it('clears them', () => {
    addScore(store, score({}))
    clearScores(store)
    expect(loadScores(store)).toEqual([])
  })

  it('ignores damaged data but keeps the good entries', () => {
    store.setItem('skyarcade.scores.v1', '{oops')
    expect(loadScores(store)).toEqual([])
    store.setItem('skyarcade.scores.v1', JSON.stringify([null, { game: 'lightning' }, score({ id: 'ok' })]))
    expect(loadScores(store).map((s) => s.id)).toEqual(['ok'])
  })

  it('reports a full or blocked store instead of crashing', () => {
    const blocked: Store = {
      getItem: () => null,
      setItem: () => {
        throw new Error('full')
      },
      removeItem: () => {},
    }
    expect(addScore(blocked, score({}))).toBe(false)
  })
})

describe('topToday', () => {
  it('puts the lowest lightning time first and skips other days and games', () => {
    const scores = [
      score({ id: 'slow', score: 300 }),
      score({ id: 'fast', score: 200 }),
      score({ id: 'yesterday', score: 100, createdAt: new Date(2026, 11, 29, 23, 59).getTime() }),
      score({ id: 'other', game: 'drones', score: 1 }),
    ]
    expect(topToday(scores, 'lightning', now).map((s) => s.id)).toEqual(['fast', 'slow'])
  })

  it('puts the highest drones score first', () => {
    const scores = [score({ id: 'low', game: 'drones', score: 10 }), score({ id: 'high', game: 'drones', score: 90 })]
    expect(topToday(scores, 'drones', now).map((s) => s.id)).toEqual(['high', 'low'])
  })

  it('ranks whoever got there first higher on a tie, and stops at 10', () => {
    const at = now.getTime()
    const tie = [score({ id: 'later', createdAt: at + 5 }), score({ id: 'first', createdAt: at })]
    expect(topToday(tie, 'lightning', now)[0].id).toBe('first')
    expect(topToday(Array.from({ length: 15 }, () => score({})), 'lightning', now)).toHaveLength(10)
  })
})

describe('placeToday', () => {
  const others = [score({ score: 200 }), score({ score: 300 }), score({ score: 100, createdAt: 0 })]

  it('says where a new score would land today', () => {
    expect(placeToday(others, 'lightning', 250, now)).toBe(2)
    expect(placeToday(others, 'lightning', 150, now)).toBe(1)
    expect(placeToday([], 'drones', 0, now)).toBe(1)
  })

  it('goes below an equal score that got there first, as the leaderboard does', () => {
    expect(placeToday(others, 'lightning', 200, now)).toBe(2)
  })
})

it('exports a spreadsheet file', () => {
  const at = new Date('2026-12-30T12:00:00Z').getTime()
  expect(toCsv([score({ createdAt: at })])).toBe('game,initials,score,time\nlightning,MG7,300,2026-12-30T12:00:00.000Z\n')
})
