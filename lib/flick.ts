// Tells one flick of a mouse or trackpad from the next. After a flick, a Mac keeps sending
// smaller and smaller movements for a second or more; those belong to the same flick.

const START = 16 // px moved before it counts as a flick
const PAUSE = 200 // ms without movement that ends one
const SMOOTH = 100 // ms over which speed is averaged
const HOLD = 900 // ms at full speed before it counts as scrolling on; a single flick has slowed down by then
const LIVELY = 0.25 // px/ms; slower than this is only the tail of a flick

export type Flick = { dir: 1 | -1 | 0; held: 1 | -1 | 0 }

// Give it every wheel event. `dir` is set once per flick; `held` stays set while someone keeps scrolling at full speed.
export function flickReader() {
  let at = -Infinity
  let axis: 'x' | 'y' = 'y'
  let dir: 1 | -1 = 1
  let sumX = 0
  let sumY = 0
  let counted = false
  let other = 0 // movement against the flick or across it, which starts a new one once there is enough
  let speed = 0
  let peak = 0
  let low = 0
  let since = 0 // when this flick began

  const begin = () => {
    counted = true
    other = 0
    peak = low = speed
    since = at
  }

  return (dx: number, dy: number, time: number): Flick => {
    const gap = time - at
    at = time
    if (gap > PAUSE) { counted = false; sumX = sumY = other = speed = 0 }

    if (!counted) {
      sumX += dx
      sumY += dy
      speed = speed * Math.exp(-gap / SMOOTH) + Math.max(Math.abs(dx), Math.abs(dy)) / SMOOTH
      axis = Math.abs(sumX) > Math.abs(sumY) ? 'x' : 'y'
      const sum = axis === 'x' ? sumX : sumY
      if (Math.abs(sum) < START) return { dir: 0, held: 0 }
      dir = sum > 0 ? 1 : -1
      begin()
      return { dir, held: 0 }
    }

    const along = (axis === 'x' ? dx : dy) * dir
    const across = axis === 'x' ? dy : dx
    if (along < 0 || Math.abs(across) > 2 * Math.abs(along)) {
      const turned = Math.abs(across) > Math.abs(along)
      const move = turned ? across : along * dir
      other = Math.sign(other) === Math.sign(move) ? other + move : move
      if (Math.abs(other) < START) return { dir: 0, held: 0 }
      if (turned) axis = axis === 'x' ? 'y' : 'x'
      dir = other > 0 ? 1 : -1
      speed = Math.abs(move) / SMOOTH
      begin()
      return { dir, held: 0 }
    }
    other = 0

    speed = speed * Math.exp(-gap / SMOOTH) + along / SMOOTH
    if (speed >= peak) peak = low = speed
    low = Math.min(low, speed)
    // It had been dying away and has clearly picked up again: a second flick
    if (low < peak * 0.7 && speed > low * 1.4 && speed > LIVELY) {
      begin()
      return { dir, held: 0 }
    }
    return { dir: 0, held: at - since > HOLD && speed > peak * 0.6 && speed > LIVELY ? dir : 0 }
  }
}
