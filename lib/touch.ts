'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'

// Keep these in step with the phone rules in globals.css.
export const NARROW = '(max-width: 720px)'
export const PHONE = '(max-width: 720px), (max-height: 480px)'
export const ABOUT_COVERS = '(max-width: 800px), (max-height: 480px)'

const useIsoLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect

export function useMedia(query: string) {
  const [on, setOn] = useState(false)
  useIsoLayout(() => {
    const m = window.matchMedia(query)
    const update = () => setOn(m.matches)
    update()
    m.addEventListener('change', update)
    return () => m.removeEventListener('change', update)
  }, [query])
  return on
}

// The size of an element, kept current. `ready` is false until the first measurement.
export function useSize<T extends HTMLElement>() {
  const ref = useRef<T | null>(null)
  const [size, setSize] = useState({ w: 1420, h: 850, ready: false })
  useIsoLayout(() => {
    const el = ref.current
    if (!el) return
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight, ready: true })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, size] as const
}

type Point = { x: number; y: number; t: number }

// One-finger drags. `move` gets the distance since the previous event, `end` the speed in px/ms.
// A mouse is ignored (desktop uses the wheel), and a drag never counts as a tap on a link.
export function useDrag(on: {
  start?: () => void
  move: (dx: number, dy: number, at: { x: number; y: number }) => void
  end: (vx: number, vy: number, cancelled: boolean) => void
}) {
  const cb = useRef(on)
  cb.current = on
  const s = useRef<{ id: number; from: Point; trail: Point[]; dragging: boolean } | null>(null)
  const block = useRef(false)

  const finish = (e: React.PointerEvent, cancelled: boolean) => {
    const d = s.current
    if (!d || d.id !== e.pointerId) return
    s.current = null
    if (!d.dragging) return
    setTimeout(() => { block.current = false }, 60)
    const recent = d.trail.filter((p) => e.timeStamp - p.t < 100)
    const a = recent[0]
    const b = recent[recent.length - 1]
    const dt = a && b ? b.t - a.t : 0
    const still = cancelled || dt < 8
    cb.current.end(still ? 0 : (b.x - a.x) / dt, still ? 0 : (b.y - a.y) / dt, cancelled)
  }

  return {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.pointerType === 'mouse' || s.current || !e.isPrimary) return
      const p = { x: e.clientX, y: e.clientY, t: e.timeStamp }
      s.current = { id: e.pointerId, from: p, trail: [p], dragging: false }
      block.current = false
    },
    onPointerMove: (e: React.PointerEvent) => {
      const d = s.current
      if (!d || d.id !== e.pointerId) return
      const p = { x: e.clientX, y: e.clientY, t: e.timeStamp }
      if (!d.dragging) {
        if (Math.hypot(p.x - d.from.x, p.y - d.from.y) < 8) return
        d.dragging = true
        block.current = true
        d.trail = [p]
        e.currentTarget.setPointerCapture(e.pointerId)
        cb.current.start?.()
        return
      }
      const last = d.trail[d.trail.length - 1]
      d.trail = [...d.trail.slice(-7), p]
      cb.current.move(p.x - last.x, p.y - last.y, p)
    },
    onPointerUp: (e: React.PointerEvent) => finish(e, false),
    onPointerCancel: (e: React.PointerEvent) => finish(e, true),
    onClickCapture: (e: React.MouseEvent) => {
      if (!block.current) return
      e.preventDefault()
      e.stopPropagation()
    },
  }
}
