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

// Opening of the Ring, in milliseconds: photos appear scattered, form a line, bend into the circle, then stand up.
export const INTRO_END = 3900
export function introStage(t: number) {
  return {
    line: ease(clamp01((t - 900) / 900)),
    circle: ease(clamp01((t - 1800) / 1100)),
    tilt: ease(clamp01((t - 1400) / 900)) * 76 * (1 - ease(clamp01((t - 2700) / 1200))),
    text: clamp01((t - 2900) / 600),
  }
}
// A steady scatter position for photo i, one per grid cell so none cover each other. Returns -0.5..0.5 on both axes.
export function scatter(i: number, n: number) {
  const cols = Math.ceil(n / 2)
  const cell = n % 5 ? (i * 5 + 3) % n : i
  const rnd = (k: number) => wrap(Math.sin((i + 1) * k) * 43758.5453, 1) - 0.5
  return { x: ((cell % cols) + 0.5 + rnd(12.9898) * 0.3) / cols - 0.5, y: (Math.floor(cell / cols) + 0.5 + rnd(78.233) * 0.3) / 2 - 0.5 }
}

// Leaving the Ring for a project
export const SPREAD = 700
export const LEAVE_FADE = 380
export const LEAVE_END = SPREAD * 0.85 + LEAVE_FADE
