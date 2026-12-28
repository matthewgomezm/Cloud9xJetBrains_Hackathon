export type Point = { x: number; y: number }

/** A random number from 0 to `count - 1` that is never `last`. Use -1 when there is no last. */
export function pickDifferent(count: number, last: number, rand: () => number = Math.random): number {
  const options = Array.from({ length: count }, (_, i) => i).filter((i) => i !== last)
  return options[Math.floor(rand() * options.length)]
}

/**
 * Builds a new lightning bolt as a list of lines: the main one first, then its branches.
 * Each line is a path of points for the scene to draw.
 */
export function makeBolt(from: Point, to: Point, rand: () => number = Math.random): Point[][] {
  const main = jaggedLine(from, to, 12, 45, rand)
  const branchCount = 1 + Math.floor(rand() * 4)

  const branches = Array.from({ length: branchCount }, () => {
    const start = main[2 + Math.floor(rand() * 7)]
    const side = rand() < 0.5 ? -1 : 1
    const end = { x: start.x + side * (60 + rand() * 120), y: start.y + 60 + rand() * 90 }
    return jaggedLine(start, end, 5, 18, rand)
  })
  return [main, ...branches]
}

/** Splits a straight line into steps, then nudges each middle point sideways. */
function jaggedLine(from: Point, to: Point, steps: number, wobble: number, rand: () => number): Point[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    if (i === 0) return from
    if (i === steps) return to
    const t = i / steps
    return {
      x: from.x + (to.x - from.x) * t + (rand() - 0.5) * 2 * wobble,
      y: from.y + (to.y - from.y) * t,
    }
  })
}

/** How far a click landed from the nearest part of the bolt, branches included. */
export function distanceToBolt(click: Point, lines: Point[][]): number {
  const distances = lines.flatMap((line) => line.slice(1).map((end, i) => distanceToSegment(click, line[i], end)))
  return Math.min(...distances)
}

function distanceToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  // How far along the segment the closest point is: 0 is at `a`, 1 is at `b`.
  const along = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)
  const t = Math.min(1, Math.max(0, along))
  return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t))
}
