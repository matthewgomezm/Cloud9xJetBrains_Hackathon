import type { Point } from './bolt'

/** Where a drone is, from `t` = 0 (just arrived) to `t` = 1 (about to leave). */
export type Flight = (t: number) => Point

/** The part of the 1280 x 720 screen drones may fly in, clear of the score and the clouds. */
export const AREA = { left: 90, right: 1190, top: 130, bottom: 560 }

export const FLIGHT_KINDS = ['hover', 'glide', 'weave', 'dart'] as const

/** Plans one drone's path. `kind` is a position in FLIGHT_KINDS, and `busy` is where other drones are. */
export function makeFlight(kind: number, busy: Point[] = []): Flight {
  switch (FLIGHT_KINDS[kind]) {
    case 'hover': {
      const home = freePoint(65, busy)
      return (t) => ({
        x: home.x + 65 * Math.sin(t * 2 * Math.PI),
        y: home.y + 35 * Math.sin(t * 4 * Math.PI),
      })
    }
    case 'glide': {
      const from = freePoint(0, busy)
      const to = pointAway(from, 0)
      return (t) => between(from, to, t)
    }
    case 'weave': {
      const from = freePoint(75, busy)
      const to = pointAway(from, 75)
      return (t) => {
        const p = between(from, to, t)
        return { x: p.x, y: p.y + 75 * Math.sin(t * 4 * Math.PI) }
      }
    }
    default: {
      // Dart: hold still, dash somewhere else, then hold still again.
      const from = freePoint(0, busy)
      const to = pointAway(from, 0)
      return (t) => between(from, to, smooth((t - 0.4) / 0.25))
    }
  }
}

/** A random point at least `margin` inside the area, and away from other drones when possible. */
function freePoint(margin: number, busy: Point[]): Point {
  let point = randomPoint(margin)
  for (let tries = 0; tries < 50 && busy.some((b) => distance(point, b) < 170); tries++) {
    point = randomPoint(margin)
  }
  return point
}

/** A random point a good flying distance from `from`: far enough to notice, near enough to follow. */
function pointAway(from: Point, margin: number): Point {
  let point = randomPoint(margin)
  while (distance(point, from) < 280 || distance(point, from) > 570) point = randomPoint(margin)
  return point
}

function randomPoint(margin: number): Point {
  return {
    x: AREA.left + margin + Math.random() * (AREA.right - AREA.left - margin * 2),
    y: AREA.top + margin + Math.random() * (AREA.bottom - AREA.top - margin * 2),
  }
}

function between(from: Point, to: Point, t: number): Point {
  return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t }
}

/** Turns steady progress into a gentle start and stop, and stays put outside 0 to 1. */
function smooth(t: number): number {
  const c = Math.min(1, Math.max(0, t))
  return c * c * (3 - 2 * c)
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}
