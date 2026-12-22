'use client'

import { useEffect, useState } from 'react'

export const clamp01 = (v: number) => Math.max(0, Math.min(v, 1))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

// Wraps v into 0..n
export const wrap = (v: number, n: number) => ((v % n) + n) % n
// The shortest way from `from` to item i in a loop of n
export const near = (i: number, from: number, n: number) => {
  const d = wrap(i - from, n)
  return from + (d > n / 2 ? d - n : d)
}
// Degrees brought into -180..180
export const half = (deg: number) => wrap(deg + 180, 360) - 180

// Keeps something on the page long enough to play its closing animation.
export function usePresence(open: boolean, ms: number) {
  const [shown, setShown] = useState(open)
  useEffect(() => {
    if (open) { setShown(true); return }
    const t = setTimeout(() => setShown(false), ms)
    return () => clearTimeout(t)
  }, [open, ms])
  return { shown: open || shown, closing: !open && shown }
}

// Opening of the Ring, in milliseconds: photos appear in a row, the row curls into the circle lying flat, then it stands up.
export const INTRO_END = 4300
export function introStage(t: number) {
  return {
    circle: ease(clamp01((t - 1700) / 1300)),
    tilt: ease(clamp01((t - 1300) / 900)) * 76 * (1 - ease(clamp01((t - 2900) / 1300))),
    text: clamp01((t - 3300) / 600),
  }
}

// Leaving the Ring for a project
export const SPREAD = 700
export const LEAVE_FADE = 380
export const LEAVE_END = SPREAD * 0.85 + LEAVE_FADE
