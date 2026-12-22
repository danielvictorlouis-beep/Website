'use client'

import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Polaroid } from '@/lib/data'
import { ratio, src } from '@/lib/img'
import { mix } from '@/lib/motion'
import { useDrag } from '@/lib/touch'
import Photo from './Photo'

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(v, b))
const useIsoLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect

const BASE = 150 // width of a Polaroid in the curve's own measurements
const BLANK = 150 / 172
const VIEW = 1000 // keep in step with the perspective of .pol in globals.css
const EYE = 0.42 // and with its perspective-origin
const RADIUS = 950
const STEP = 0.2 // angle between neighbours on the curve
const FRONT = 420 // how far forward an open Polaroid comes, clear of all the others

// Scrolling adds speed, which builds up softly and then coasts to a stop.
const PUSH = 0.019 // photos per second, for each pixel scrolled
const TOP_SPEED = 5 // photos per second
const PICK_UP = 9
const COAST = 2.5
const SPRING = 10 // opening, closing and the grid

const SMALL = 480
const SHARP = 900
const OPEN = 1200
const NEAR = 6 // Polaroids this close to the front are drawn at full size

type Pose = { x: number; y: number; z: number; ry: number; rz: number; k: number; op: number }
type Spring = { v: number; speed: number }

const blend = (a: Pose, b: Pose, t: number): Pose => ({
  x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), z: mix(a.z, b.z, t),
  ry: mix(a.ry, b.ry, t), rz: mix(a.rz, b.rz, t), k: mix(a.k, b.k, t), op: mix(a.op, b.op, t),
})

// A spring without any bounce. Returns true while it is still moving.
function spring(s: Spring, to: number, dt: number, rate: number, instant: boolean) {
  const d = s.v - to
  if (instant || (Math.abs(d) < 0.0005 && Math.abs(s.speed) < 0.005)) {
    s.v = to
    s.speed = 0
    return false
  }
  const c = s.speed + rate * d
  const e = Math.exp(-rate * dt)
  s.v = to + (d + c * dt) * e
  s.speed = (s.speed - rate * c * dt) * e
  return true
}

const nameOf = (item: Polaroid, i: number) => (item.caption ? `Polaroid: ${item.caption}` : `Polaroid ${i + 1}`)

// Where the curve was left, so coming back to this view finds it in the same place
let lastPos: number | null = null

const Card = memo(function Card({ item, i, open, first, onPress, onReach }: {
  item: Polaroid
  i: number
  open: boolean
  first: boolean // near the front when the page opens
  onPress: (i: number) => void
  onReach: (i: number) => void
}) {
  const img = item.image
  return (
    <button
      type="button"
      aria-label={nameOf(item, i)}
      aria-pressed={open}
      onClick={() => onPress(i)}
      onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) onReach(i) }}
      style={{ aspectRatio: `${img ? ratio(img) : BLANK}` }}
    >
      {img ? (
        <img
          src={src(img, first ? SHARP : SMALL)}
          width={img.width}
          height={img.height}
          alt={img.alt || ''}
          fetchPriority={first ? 'high' : 'low'}
          decoding="async"
          draggable={false}
          className="pol-face"
          style={{ height: 'auto', aspectRatio: `${ratio(img)}`, background: img.lqip ? `center / cover no-repeat url(${img.lqip})` : '#dcdcda' }}
        />
      ) : (
        <span className="pol-blank pol-face"><span /></span>
      )}
    </button>
  )
})

export default function Polaroids({ items, w, h, ready, phone, sideways, reduce, active, className }: {
  items: Polaroid[]
  w: number
  h: number
  ready: boolean
  phone: boolean
  sideways: boolean
  reduce: boolean
  active: boolean
  className: string
}) {
  const N = items.length
  const rest = Math.floor(N * 0.4)
  const [start] = useState(() => clamp(lastPos ?? rest, 0, Math.max(N - 1, 0)))
  const [open, setOpen] = useState(-1)
  const [all, setAll] = useState(false)

  // ---------- Measurements
  const scale = sideways ? Math.min(0.85, (h - 66) / 330) : phone ? Math.min(1.25, w / 330, h / 520) : clamp(Math.min(w / 950, h / 560), 1, 1.6)
  const top = h * (sideways ? 0.38 : 0.48)
  const centred = w < 1100 // no room to park an open Polaroid at the side
  const cols = Math.ceil(Math.sqrt(N * 1.25)) || 1
  const rows = Math.ceil(N / cols) || 1
  const gap = Math.min(260, (w - 48) / cols, (h - 130) / (rows * 1.06))
  const near = VIEW / (VIEW - FRONT)

  // Size and place of an open Polaroid on the screen
  const openBox = (i: number) => {
    const r = ratio(items[i]?.image, items[i]?.image ? 0.8 : BLANK)
    const width = centred
      ? Math.min(w * 0.818, h * (sideways ? 0.7 : 0.5) * r, 337 * scale)
      : Math.min(h * 0.72 * r, w * 0.34)
    const cy = sideways ? 10 + width / r / 2 : centred ? h * EYE + (top - 20 * scale - h * EYE) * 1.25 : h * 0.46
    return { width, height: width / r, cx: centred ? w / 2 : Math.max(24 + width / 2, w * 0.25), cy }
  }

  // ---------- Motion: written straight to the page on every screen refresh, without redrawing the rest of the site
  const space = useRef<HTMLDivElement | null>(null)
  const m = useRef({
    pos: start, speed: 0, push: 0,
    goal: null as number | null, // where the curve is gliding to by itself
    held: false,
    grid: { v: 0, speed: 0 } as Spring,
    dim: { v: 0, speed: 0 } as Spring,
    opened: [] as Spring[],
    level: items.map((_, i): number => (Math.abs(i - start) < NEAR ? SHARP : SMALL)), // photo width asked for so far
    back: 0,
    raf: 0, last: 0,
  }).current

  const sharpen = (el: HTMLImageElement, i: number, width: number) => {
    const img = items[i].image
    if (!img || (m.level[i] || 0) >= width) return
    m.level[i] = width
    const next = new Image()
    next.src = src(img, width)
    // Swapped in only once it is ready to draw, so nothing flashes
    next.decode().then(() => { if (m.level[i] === width) { el.decoding = 'sync'; el.src = next.src } }).catch(() => { m.level[i] = 0 })
  }

  const paint = () => {
    const cards = space.current?.children
    if (!cards) return
    for (let i = 0; i < N; i++) {
      const card = cards[i] as HTMLElement
      const face = card?.firstElementChild as HTMLElement | null
      if (!face) continue
      const t = i - m.pos
      const th = t * STEP
      const o = m.opened[i]?.v || 0
      const front = open === i || o > 0.03

      let p: Pose = {
        x: RADIUS * Math.sin(th) * scale,
        y: (-t * 30 + 60 * Math.sin(t * 0.35)) * scale,
        // Behind an open Polaroid in the centre, the rest step back so none shows through it
        z: RADIUS * Math.cos(th) - RADIUS * 0.72 - (centred ? 150 * m.dim.v : 0),
        ry: th * 57.3, rz: 0, k: scale, op: Math.abs(th) > 2.5 ? 0 : 1,
      }
      if (m.grid.v > 0) {
        p = blend(p, {
          x: ((i % cols) - (cols - 1) / 2) * gap,
          y: (Math.floor(i / cols) - (rows - 1) / 2) * gap * 1.06 - 10,
          z: 0, ry: 0, rz: ((i * 37) % 7) - 3, k: gap / 195, op: 1,
        }, m.grid.v)
      }
      p.op *= mix(1, centred ? 0.15 : 0.9, m.dim.v)
      const hidden = p.op < 0.01 && !front
      if (hidden !== (face.style.visibility === 'hidden')) face.style.visibility = hidden ? 'hidden' : ''
      if (hidden && card.style.transform) continue

      let width = 0
      if (front) {
        const box = openBox(i)
        width = box.width
        // Lift it in front of the others straight away, looking the same size, so it never cuts through them
        const f = VIEW / (VIEW - p.z) / near
        p = { ...p, x: p.x * f, y: (top + p.y - h * EYE) * f + h * EYE - top, z: FRONT, k: p.k * f }
        // Undo the perspective, so it lands exactly where openBox says
        p = blend(p, {
          x: (box.cx - w / 2) / near,
          y: (box.cy - h * EYE) / near + h * EYE - top,
          z: FRONT, ry: 0, rz: 0, k: width / (BASE * near), op: 1,
        }, o)
      }
      card.style.transform = `translate(-50%, -50%) translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, ${p.z.toFixed(2)}px) rotateY(${p.ry.toFixed(2)}deg) rotate(${p.rz.toFixed(2)}deg) scale(${p.k.toFixed(4)})`
      card.style.zIndex = `${front ? 3000 : Math.round(2000 + p.z)}`
      face.style.opacity = p.op.toFixed(3)

      // Browsers draw a moving photo at its layout size and then stretch the result, which blurs it.
      // So each photo is laid out as large as it will appear, and scaled back down.
      if (!(face instanceof HTMLImageElement)) continue
      const sharp = front ? width / BASE : all && m.grid.v > 0.97 ? gap / 195 : Math.abs(t) < NEAR ? (VIEW / (VIEW - RADIUS * 0.28)) * scale : 1
      const s = Math.max(1, sharp).toFixed(3)
      if (face.style.getPropertyValue('--sharp') !== s) face.style.setProperty('--sharp', s)
      if (front && width * window.devicePixelRatio > SHARP) sharpen(face, i, OPEN)
      else if (front || (!all && Math.abs(t) < NEAR + 2)) sharpen(face, i, SHARP)
    }
  }

  const frame = (now: number) => {
    const dt = m.last ? Math.min((now - m.last) / 1000, 0.05) : 1 / 60
    m.last = now
    let moving = false
    if (m.goal !== null && !m.held) {
      const s = { v: m.pos, speed: m.speed }
      moving = spring(s, m.goal, dt, SPRING * 0.8, reduce)
      m.pos = s.v
      m.speed = s.speed
      if (!moving) m.goal = null
    } else if (!m.held) {
      m.speed += (m.push - m.speed) * (1 - Math.exp(-PICK_UP * dt))
      m.push *= Math.exp(-COAST * dt)
      m.pos += m.speed * dt
      if (Math.abs(m.speed) < 0.004 && Math.abs(m.push) < 0.004) m.speed = m.push = 0
      else moving = true
      // Scrolling past either end lays them all out
      if (!all && N && (m.pos >= Math.max(N - 0.5, 1) || m.pos <= -1.5)) showAll(m.pos < 0 ? 1 : -1)
    }
    moving = spring(m.grid, all ? 1 : 0, dt, SPRING * 0.8, reduce) || moving
    moving = spring(m.dim, open >= 0 ? 1 : 0, dt, SPRING, reduce) || moving
    for (let i = 0; i < N; i++) {
      const s = m.opened[i]
      if (s || open === i) moving = spring((m.opened[i] ??= { v: 0, speed: 0 }), open === i ? 1 : 0, dt, SPRING, reduce) || moving
    }
    paint()
    lastPos = clamp(m.pos, 0, Math.max(N - 1, 0))
    if (moving) m.raf = requestAnimationFrame((n) => latest.current.frame(n))
    else m.raf = m.last = 0
  }
  const wake = () => { if (!m.raf) m.raf = requestAnimationFrame((n) => latest.current.frame(n)) }

  const showAll = (back: number) => {
    m.push = m.speed = 0
    m.goal = null
    m.back = back
    left.current = 0
    setOpen(-1)
    setAll(true)
  }
  const showCurve = (at: number) => {
    m.push = m.speed = 0
    m.goal = null
    m.pos = clamp(at, 0, Math.max(N - 1, 0))
    if (phone) m.level = [] // the phone's grid replaced the photos, so they start small again
    setOpen(-1)
    setAll(false)
  }

  const left = useRef(0) // scrolling so far to leave the grid
  const wheel = (e: WheelEvent) => {
    if (phone && all) return
    const across = Math.abs(e.deltaX) > Math.abs(e.deltaY)
    if (across) e.preventDefault() // or the browser goes back a page
    const d = (across ? e.deltaX : e.deltaY) * (e.deltaMode === 1 ? 16 : 1)
    if (!d) return
    if (all) {
      left.current = Math.max(0, left.current + d * m.back)
      if (left.current > 150) showCurve(m.pos)
      return
    }
    if (open >= 0) setOpen(-1)
    m.goal = null
    if (reduce) m.pos += d * (PUSH / COAST)
    else m.push = clamp(m.push + d * PUSH, -TOP_SPEED, TOP_SPEED)
    wake()
  }

  // The loop and the listener always use the current sizes and state
  const latest = useRef({ frame, wheel })
  latest.current = { frame, wheel }

  const root = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    const el = root.current
    if (!el) return
    const on = (e: WheelEvent) => latest.current.wheel(e)
    el.addEventListener('wheel', on, { passive: false })
    return () => el.removeEventListener('wheel', on)
  }, [])
  useIsoLayout(() => { paint(); wake() }, [w, h, open, all, phone, sideways, reduce, items])
  useEffect(() => () => { cancelAnimationFrame(m.raf); m.raf = m.last = 0 }, [m])

  const toFront = (i: number) => { m.push = 0; m.goal = i }
  const drag = useDrag({
    start: () => {
      if (all) return
      m.held = true
      m.push = m.speed = 0
      m.goal = null
      setOpen(-1)
    },
    move: (dx) => {
      if (all) return
      m.pos = clamp(m.pos - dx / (245 * scale), 0, Math.max(N - 1, 0))
      wake()
    },
    end: (vx) => {
      m.held = false
      if (all) return
      m.speed = clamp((-vx * 1000) / (245 * scale), -12, 12)
      m.goal = clamp(Math.round(m.pos - (vx * 180) / (245 * scale)), 0, Math.max(N - 1, 0))
      wake()
    },
  })

  const press = useRef((_: number) => {})
  press.current = (i) => {
    m.push = 0
    if (centred && !all) toFront(i)
    setOpen(open === i ? -1 : i)
  }
  const reach = useRef((_: number) => {})
  reach.current = (i) => {
    if (all) return
    toFront(i)
    setOpen(-1)
    wake()
  }
  const [onPress] = useState(() => (i: number) => press.current(i))
  const [onReach] = useState(() => (i: number) => reach.current(i))

  const box = open >= 0 ? openBox(open) : null
  return (
    <div ref={root} className={`${className} pol${phone && all ? ' pol-all' : ''}`} inert={!active} {...drag}>
      <p style={{ position: 'absolute', left: 24, top: 22, margin: 0 }}>{new Date().getFullYear()}</p>
      <button type="button" className="icon-btn" aria-label={all ? 'Back to the curve' : 'Show all Polaroids'} onClick={() => (all ? showCurve(m.pos <= 0 || m.pos >= N - 1 ? rest : m.pos) : showAll(-1))}>
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><circle cx="3" cy="3" r="1.4" fill="currentColor" /><circle cx="9" cy="3" r="1.4" fill="currentColor" /><circle cx="3" cy="9" r="1.4" fill="currentColor" /><circle cx="9" cy="9" r="1.4" fill="currentColor" /></svg>
      </button>
      {phone && all ? (
        <div className="pol-grid" onPointerDown={(e) => e.stopPropagation()}>
          {items.map((item, i) => (
            <button key={item._id} type="button" aria-label={nameOf(item, i)} onClick={() => { showCurve(i); setOpen(i) }} style={{ rotate: `${((i * 37) % 7) - 3}deg` }}>
              {item.image ? <Photo img={item.image} sizes="33vw" className="pol-shadow" /> : <span className="pol-blank pol-shadow"><span /></span>}
            </button>
          ))}
        </div>
      ) : (
        <div ref={space} className="pol-space" style={{ top, opacity: ready ? undefined : 0 }}>
          {items.map((item, i) => (
            <Card key={item._id} item={item} i={i} open={open === i} first={Math.abs(i - start) < NEAR} onPress={onPress} onReach={onReach} />
          ))}
        </div>
      )}
      {box && items[open]?.caption && (
        <p className="pol-cap" style={{ left: box.cx, top: box.cy + box.height / 2 + (sideways ? 8 : 18) }}>{items[open].caption}</p>
      )}
      {!N && <p className="empty" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Add Polaroids in the dashboard.</p>}
    </div>
  )
}
