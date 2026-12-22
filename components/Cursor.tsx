'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'

const DOT = 14
const TARGETS = '.pill, .switch button, .switch a, .filters button, .chips button, .zoom button, .icon-btn, .about a, .next a, .sizes button, .buy, .lightbox-close'

// With a mouse, the pointer is a dot that stretches to fit the button under it. Touch screens never see it.
export default function Cursor() {
  const ref = useRef<HTMLDivElement>(null)
  const admin = usePathname().startsWith('/admin') // the dashboard keeps the normal pointer
  useEffect(() => {
    if (admin) return
    const el = ref.current
    if (!el || !window.matchMedia('(hover:hover) and (pointer:fine)').matches) return
    const follow = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0.28
    let mouse = { x: 0, y: 0 }
    let over: Element | null = null
    let box: number[] | null = null
    let raf = 0
    let last = 0
    let host: Element = document.body
    const tick = (now: number) => {
      const r = over?.isConnected ? over.getBoundingClientRect() : null
      const pad = over?.matches('.pill, .buy, .sizes button') ? 0 : 4
      const to = r && r.width ? [r.left - pad, r.top, r.width + pad * 2, r.height] : [mouse.x - DOT / 2, mouse.y - DOT / 2, DOT, DOT]
      const k = 1 - Math.pow(1 - follow, Math.min((now - last) / (1000 / 60), 6))
      last = now
      box = box ? box.map((v, i) => v + (to[i] - v) * k) : to
      const there = box.every((v, i) => Math.abs(v - to[i]) < 0.1)
      if (there) box = to
      el.style.transform = `translate(${box[0].toFixed(1)}px, ${box[1].toFixed(1)}px)`
      el.style.width = `${box[2].toFixed(1)}px`
      el.style.height = `${box[3].toFixed(1)}px`
      // Rest when nothing moves, unless it is holding a button that might
      raf = there && !r ? 0 : requestAnimationFrame(tick)
    }
    const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick) } }
    const hide = () => { el.style.opacity = '0'; box = null }
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return hide()
      document.documentElement.classList.add('dot-cursor')
      // A full-size photo opens above everything else, so the dot moves into it
      const now = document.querySelector('dialog[open]') || document.body
      if (now !== host || el.parentElement !== now) { host = now; now.appendChild(el) }
      mouse = { x: e.clientX, y: e.clientY }
      over = e.target instanceof Element ? e.target.closest(TARGETS) : null
      el.style.opacity = '1'
      wake()
    }
    window.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', hide)
    window.addEventListener('blur', hide)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', hide)
      window.removeEventListener('blur', hide)
      document.documentElement.classList.remove('dot-cursor')
    }
  }, [admin])
  // The outer element stays put for React; the dot itself may move into an open dialog
  return <div aria-hidden="true"><div ref={ref} className="dot" /></div>
}
