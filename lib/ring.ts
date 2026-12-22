// Lays photos around a circle of radius 1 so that the gap between every two neighbours is the same,
// whatever their shapes. All photos cover the same area, so none looks bigger than the rest.
const GAP = 0.24 // gap between neighbours, as a share of a square photo's side

type Point = [number, number]

export const ringShape = (ratio: number) => ({ w: Math.sqrt(ratio), h: 1 / Math.sqrt(ratio) })

function corners(ratio: number, size: number, angle: number): Point[] {
  const { w, h } = ringShape(ratio)
  const sin = Math.sin(angle)
  const cos = Math.cos(angle)
  return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([sx, sy]) => {
    const x = (sx * w * size) / 2
    const y = 1 + (sy * h * size) / 2
    return [x * cos + y * sin, y * cos - x * sin]
  })
}

function toEdge([px, py]: Point, [ax, ay]: Point, [bx, by]: Point) {
  const dx = bx - ax
  const dy = by - ay
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(px - ax - t * dx, py - ay - t * dy)
}

// Do two rectangles overlap? They don't if some side of either one separates them.
function overlap(a: Point[], b: Point[]) {
  return ![a, b].some((r) => [0, 1].some((i) => {
    const nx = r[i + 1][1] - r[i][1]
    const ny = r[i][0] - r[i + 1][0]
    const on = (s: Point[]) => s.map(([x, y]) => x * nx + y * ny)
    const pa = on(a)
    const pb = on(b)
    return Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)
  }))
}

function distance(a: Point[], b: Point[]) {
  if (overlap(a, b)) return 0
  let min = Infinity
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    min = Math.min(min, toEdge(a[i], b[j], b[(j + 1) % 4]), toEdge(b[i], a[j], a[(j + 1) % 4]))
  }
  return min
}

// The largest value in lo..hi for which `fits` holds
function largest(lo: number, hi: number, fits: (v: number) => boolean) {
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2
    if (fits(mid)) lo = mid
    else hi = mid
  }
  return lo
}

// size: side of a square photo. angles: where each photo sits, in degrees from the top. reach: how far the outermost corner is from the centre.
export function ringLayout(ratios: number[]) {
  const n = ratios.length
  const steps = (size: number) => {
    const known = new Map<string, number>()
    return ratios.map((r, i) => {
      const next = ratios[(i + 1) % n]
      const key = [r, next].map((v) => v.toFixed(3)).sort().join()
      let step = known.get(key)
      if (step === undefined) {
        const a = corners(r, size, 0)
        step = largest(0, Math.PI / 2, (angle) => distance(a, corners(next, size, angle)) < GAP * size)
        known.set(key, step)
      }
      return step
    })
  }
  const total = (list: number[]) => list.reduce((a, b) => a + b, 0)
  const size = largest(0.02, 0.9, (v) => total(steps(v)) <= Math.PI * 2)
  const list = steps(size)
  const scale = 360 / total(list)
  const angles: number[] = []
  list.reduce((at, step) => { angles.push(at); return at + step * scale }, 0)
  const reach = Math.max(...ratios.map((r) => { const { w, h } = ringShape(r); return Math.hypot(1 + (h * size) / 2, (w * size) / 2) }))
  return { size, angles, reach }
}
