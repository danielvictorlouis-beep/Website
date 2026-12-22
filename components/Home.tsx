'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Polaroid, Project, Settings, Img } from '@/lib/data'
import { src, ratio } from '@/lib/img'
import { ABOUT_COVERS, NARROW, PHONE, useDrag, useMedia, useSize } from '@/lib/touch'
import { INTRO_END, LEAVE_END, LEAVE_FADE, SPREAD, clamp01, ease, half, introStage, mix, near, usePresence, wrap } from '@/lib/motion'
import { flickReader } from '@/lib/flick'
import { ringLayout, ringShape } from '@/lib/ring'
import Bars from './Bars'
import { FadeLink, plainClick } from './PageFade'
import Photo from './Photo'

type Mode = 'ring' | 'stack' | 'list' | 'polaroid'
const MODES: Mode[] = ['ring', 'stack', 'list', 'polaroid']
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(v, hi))
type Frame = { img: Img | null; project: Project | null; key: string }

const CAT_LABEL: Record<string, string> = {
  photography: 'Photography', production: 'Production', editorial: 'Editorial', campaign: 'Campaign', music: 'Music', film: 'Film',
}
const cap = (c: string) => CAT_LABEL[c] || c
const CAT_ORDER = Object.keys(CAT_LABEL)

// The opening plays once per visit, not every time someone comes back to the home page.
let introPlayed = false
const LINGER = 2500 // how long the Ring and Stack hold still after someone moves them
const RING_MS = 800 // one photo's move in the Ring, however hard the scroll
const RING_REST = 300 // pause on each photo while someone keeps scrolling
const STACK_MS = 600 // one photo's move in the Stack
const STACK_REST = 150
const LIST_MS = 450 // one name's move in the List
const LIST_REST = 60
const SWAP = 350 // crossfade between views

function useReducedMotion() {
  const [r, setR] = useState(false)
  useEffect(() => {
    const m = window.matchMedia('(prefers-reduced-motion: reduce)')
    setR(m.matches)
    const on = () => setR(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return r
}

// One frame per project, showing its cover. Any frames left over stay empty.
function frames(projects: Project[], n: number): Frame[] {
  return Array.from({ length: n }, (_, i) => {
    const p = projects[i]
    return { img: p ? p.cover || p.gallery[0] || null : null, project: p || null, key: p ? p._id : 'e' + i }
  })
}

// Eases a value toward its target on every screen refresh (no CSS transitions to fight).
// With `pace` set to a time in ms, it takes that long instead, starting and stopping softly.
function useGlide(target: number, k = 0.14, instant = false, pace?: { current: number }) {
  const [v, setV] = useState(target)
  const cur = useRef(target)
  const tgt = useRef(target)
  const raf = useRef<number | null>(null)
  const speed = useRef(k)
  tgt.current = target
  speed.current = k
  const vel = useRef(0) // per ms
  const move = useRef<{ from: number; vel: number; ms: number; start: number } | null>(null)
  useEffect(() => {
    let last = 0
    move.current = pace?.current && target !== cur.current ? { from: cur.current, vel: vel.current, ms: pace.current, start: 0 } : null
    const tick = (now: number) => {
      // k is the share covered in 1/60 s, so the speed is the same at any refresh rate
      const step = last ? Math.min((now - last) / (1000 / 60), 6) : 1
      last = now
      const d = tgt.current - cur.current
      const m = move.current
      if (m && !instant) {
        if (!m.start) m.start = now - 1000 / 60
        const u = Math.min((now - m.start) / m.ms, 1)
        if (u < 1) {
          // Carries on from the speed it already had, and arrives at rest
          const next = m.from + (tgt.current - m.from) * u * u * (3 - 2 * u) + m.vel * m.ms * u * (1 - u) * (1 - u)
          vel.current = (next - cur.current) / Math.max(step * (1000 / 60), 1)
          cur.current = next
          setV(next)
          raf.current = requestAnimationFrame(tick)
          return
        }
      }
      if (instant || m || Math.abs(d) < 0.0005) {
        move.current = null
        vel.current = 0
        cur.current = tgt.current
        setV(tgt.current)
        raf.current = null
        return
      }
      const by = d * (1 - Math.pow(1 - speed.current, step))
      vel.current = by / Math.max(step * (1000 / 60), 1)
      cur.current += by
      setV(cur.current)
      raf.current = requestAnimationFrame(tick)
    }
    if (!raf.current) raf.current = requestAnimationFrame(tick)
  }, [target, instant, pace])
  useEffect(() => () => { if (raf.current) cancelAnimationFrame(raf.current) }, [])
  return v
}

// Collects wheel movement and applies it once per screen refresh, so a fast
// trackpad doesn't trigger dozens of redraws a second.
// `sideways` lets a left or right swipe count as well as up and down.
const wheelMove = (e: React.WheelEvent) => (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY)
function useFrameWheel(apply: (dy: number) => void, sideways = false) {
  const pending = useRef(0)
  const raf = useRef<number | null>(null)
  const fn = useRef(apply)
  fn.current = apply
  useEffect(() => () => { if (raf.current) cancelAnimationFrame(raf.current) }, [])
  return (e: React.WheelEvent) => {
    pending.current += sideways ? wheelMove(e) : e.deltaY
    if (raf.current) return
    raf.current = requestAnimationFrame(() => {
      raf.current = null
      const dy = pending.current
      pending.current = 0
      if (dy) fn.current(dy)
    })
  }
}

// Moves one place per flick, however hard it is (for the Ring, Stack and List). Each move takes `ms`, and
// there is a pause of `rest` on each place while someone keeps scrolling.
function useFlickSteps(go: (dir: number) => void, ms: number, rest: number) {
  const [read] = useState(flickReader)
  const busy = useRef(0) // when the current move ends
  const next = useRef<ReturnType<typeof setTimeout> | null>(null)
  const fn = useRef(go)
  fn.current = go
  const [steps] = useState(() => {
    const stop = () => {
      if (next.current) clearTimeout(next.current)
      next.current = null
    }
    const step = (dir: number) => {
      next.current = null
      busy.current = performance.now() + ms
      fn.current(dir)
    }
    const wheel = (e: React.WheelEvent, ignore = false) => {
      const { dir, held } = read(e.deltaX, e.deltaY, e.timeStamp)
      if (ignore) return
      const wait = busy.current - performance.now()
      if (dir) {
        stop()
        // A second flick during a move waits for it to finish
        if (wait > 0) next.current = setTimeout(() => step(dir), wait)
        else step(dir)
      } else if (held && wait < -rest && !next.current) step(held)
    }
    return { stop, wheel }
  })
  useEffect(() => steps.stop, [steps])
  return steps
}

export default function Home({
  settings,
  projects,
  polaroids,
  initialView,
  initialPanel,
}: {
  settings: Settings
  projects: Project[]
  polaroids: Polaroid[]
  initialView?: Mode
  initialPanel?: 'work' | 'about'
}) {
  const L = settings.labels
  const reduce = useReducedMotion()

  const [mode, setMode] = useState<Mode>(initialView || 'ring')
  const [workOpen, setWorkOpen] = useState(initialPanel === 'work')
  const [aboutOpen, setAboutOpen] = useState(initialPanel === 'about')

  // ---------- Screen
  const router = useRouter()
  const [stageRef, { w, h, ready }] = useSize<HTMLElement>()
  const phone = useMedia(PHONE)
  const narrow = useMedia(NARROW)
  const aboutCovers = useMedia(ABOUT_COVERS)
  const sideways = phone && !narrow
  const [touching, setTouching] = useState(false)
  const glide = (k: number) => (touching ? 0.5 : k)

  // The view being left stays for a moment so the two can crossfade
  const [was, setWas] = useState<Mode | null>(null)
  const [swapped, setSwapped] = useState(false)
  useEffect(() => {
    if (!was) return
    const t = setTimeout(() => setWas(null), SWAP)
    return () => clearTimeout(t)
  }, [was, mode])
  const viewClass = (m: Mode) => `view${mode !== m ? ' view-out' : swapped ? ' view-in' : ''}`
  const work = usePresence(workOpen, reduce ? 0 : 240)
  const about = usePresence(aboutOpen, reduce ? 0 : 240)

  // Hold the slow movement for a moment after someone scrolls, drags or presses something
  const quiet = useRef(0)
  const touched = () => { quiet.current = performance.now() + LINGER }

  // The address keeps the current view, so the browser's Back button returns to it.
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get('view')
    const m = MODES.find((x) => x === v)
    if (m) setMode(m)
  }, [])

  // Escape closes the open panel
  useEffect(() => {
    if (!workOpen && !aboutOpen) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setWorkOpen(false); setAboutOpen(false) } }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [workOpen, aboutOpen])

  // ---------- Ring
  // The circle fills the stage. Photos are as wide as they can be before upright ones touch their neighbours.
  const ringN = Math.max(14, projects.length)
  const ringDeg = 360 / ringN
  const ringFrames = useMemo(() => frames(projects, ringN), [projects, ringN])
  const ringH = phone ? h - 66 : h
  const ringRoom = phone ? Math.min(w, ringH) / 2 - 8 : Math.min(w / 2 - 48, h * 0.48 - 12, h * 0.52 - 64)
  const ringRatios = useMemo(() => ringFrames.map((fr) => (fr.project && fr.img ? ratio(fr.img) : 1 / 1.26)), [ringFrames])
  const layout = useMemo(() => ringLayout(ringRatios), [ringRatios])
  const ringR = Math.max(40, ringRoom / layout.reach)
  const ringThumb = ringR * layout.size // side of a square photo; other shapes cover the same area
  const ringAngle = (i: number) => layout.angles[wrap(i, ringN)] + Math.floor(i / ringN) * 360
  // How far the circle has turned when it is v photos round
  const ringTurned = (v: number) => mix(ringAngle(Math.floor(v)), ringAngle(Math.floor(v) + 1), v - Math.floor(v))
  const ringTop = phone ? `${ringH / 2}px` : '48%'
  const ringZoom = Math.max(1.5, (phone ? Math.min(w * 0.6, (ringH - 120) / 1.8) : Math.min(w * 0.28, (h - 300) / 1.3)) / ringThumb)
  const [spin, setSpin] = useState(0)
  const [spun, setSpun] = useState(false)
  // A sideways phone is too short for the whole circle, so it opens on the top of the arc.
  useEffect(() => { if (sideways) setP((v) => (v === 0 ? 1 : v)) }, [sideways])
  const [p, setP] = useState(0)
  // The opening: t runs from 0 to INTRO_END. Scrolling and dragging start working once it has finished.
  const [t, setT] = useState(() => (introPlayed || mode !== 'ring' || initialPanel ? INTRO_END : 0))
  const intro = t < INTRO_END
  const ringPace = useRef(0) // set while the Ring moves by whole photos; 0 lets it follow a finger or drift
  const gspin = useGlide(intro ? 0 : spin, glide(0.08), reduce, ringPace)
  const [hov, setHov] = useState<Project | null>(null)
  const zoomPace = useRef(RING_MS)
  const gp = useGlide(intro ? 0 : p, 0.08, reduce, zoomPace)
  const z = gp
  const s = 1 + z * (ringZoom - 1)
  const rot = ringTurned(gspin)
  const topIndex = Math.round(gspin)
  const atTop = ringFrames[((topIndex % ringN) + ringN) % ringN]
  const zoomIn = () => { if (intro) return; touched(); ringStill(); ringPace.current = RING_MS; setP(1); setSpin((v) => Math.round(v) + (p > 0 ? 1 : 0)) }
  const zoomOut = () => { if (intro) return; touched(); ringStill(); setP(0) }
  // The circle loads small photos. Zoomed in, the ones near the top swap to sharper copies if they are drawn big enough to need them.
  const ringWidth = (i: number) => {
    const away = (((i - topIndex) % ringN) + ringN) % ringN
    return p > 0 && ringThumb * ringZoom > 170 && Math.min(away, ringN - away) <= 3 ? 960 : 480
  }
  // p is the zoom (0 whole circle, 1 close up) and spin the turn, counted in photos and free to go either way.
  // Each flick moves exactly one photo at a steady pace. The first one also zooms in.
  const ringFlick = useFlickSteps((dir) => {
    touched()
    ringPace.current = RING_MS
    setP(1)
    // The circle may have drifted between two photos, so go to the next one that is a real move away
    setSpin((v) => (dir > 0 ? Math.floor(v + 0.15) + 1 : Math.ceil(v - 0.15) - 1))
  }, RING_MS, RING_REST)
  const ringStill = ringFlick.stop
  const ringWheel = (e: React.WheelEvent) => {
    if (!intro && !leave) touched()
    ringFlick.wheel(e, intro || !!leave)
  }
  useEffect(() => ringStill, [mode, workOpen, aboutOpen, ringStill])
  // Escape goes back to the whole circle
  useEffect(() => {
    if (mode !== 'ring' || !p || sideways || workOpen || aboutOpen) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { ringStill(); setP(0) } }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [mode, p, sideways, workOpen, aboutOpen])
  // Keep a sideways swipe from also going back a page in the browser
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const hold = (e: WheelEvent) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) e.preventDefault() }
    el.addEventListener('wheel', hold, { passive: false })
    return () => el.removeEventListener('wheel', hold)
  }, [stageRef])

  const ringTurn = (dx: number, dy: number, at: { x: number; y: number }) => {
    const box = stageRef.current?.getBoundingClientRect()
    if (!box) return 0
    if (z > 0.5) return ((dx / (ringR * s)) * 57.3) / ringDeg
    const cx = at.x - box.left - box.width / 2
    const cy = at.y - box.top - (phone ? ringH / 2 : box.height * 0.48)
    // How far the finger travelled around the centre
    return (((cx * dy - cy * dx) / Math.max(cx * cx + cy * cy, 3600)) * 57.3) / ringDeg
  }
  // Where photo i sits: centred on the circle, turned to face outwards.
  const ringSpot = (i: number) => `translate(-50%, -50%) rotate(${ringAngle(i).toFixed(2)}deg) translateY(${(-ringR * s).toFixed(1)}px)`
  const blank = ringShape(1 / 1.26)
  const ringBlank = { width: ringThumb * s * blank.w, height: ringThumb * s * blank.h, fontSize: ringThumb * s * 0.13 }
  const ringLast = useRef({ x: 0, y: 0 })
  const ringFrom = useRef(0)
  const ringDrag = useDrag({
    start: () => { if (intro) return; ringStill(); ringPace.current = 0; ringFrom.current = Math.round(spin); setTouching(true); setSpun(true) },
    move: (dx, dy, at) => { if (intro) return; ringLast.current = at; setSpin((v) => v - ringTurn(dx, dy, at)) },
    end: (vx, vy) => { if (intro) return; touched(); setTouching(false); 
      ringPace.current = RING_MS
      const from = ringFrom.current
      setSpin((v) => {
        const to = Math.round(v - ringTurn(vx * 200, vy * 200, ringLast.current))
        // Close up, a flick of the finger also goes one photo at most, unless it was dragged further
        return p > 0 ? clamp(to, Math.min(from - 1, Math.round(v)), Math.max(from + 1, Math.round(v))) : to
      })
    },
  })

  // Play the opening once the first photos have arrived, or after a second if they are slow.
  const ringRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!intro) return
    if (reduce || sideways || mode !== 'ring') { introPlayed = true; setT(INTRO_END); return }
    if (!ready) return
    let raf = 0
    let gone = false
    const play = () => {
      let last = performance.now()
      let at = 0
      const tick = (now: number) => {
        at += Math.min(now - last, 50)
        last = now
        if (at >= INTRO_END) introPlayed = true
        setT(Math.min(at, INTRO_END))
        if (at < INTRO_END) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }
    const imgs = [...(ringRef.current?.querySelectorAll('img') || [])]
    Promise.race([
      Promise.all(imgs.map((im) => im.decode().catch(() => {}))),
      new Promise((r) => setTimeout(r, 1000)),
    ]).then(() => { if (!gone) play() })
    return () => { gone = true; cancelAnimationFrame(raf) }
  }, [intro, reduce, sideways, mode, ready])

  // Opening a project: the other photos spread apart and fade, the chosen one straightens, then the page follows.
  const [leave, setLeave] = useState<{ i: number; t: number } | null>(null)
  const leaving = useRef(0)
  useEffect(() => () => cancelAnimationFrame(leaving.current), [])
  const openProject = (e: React.MouseEvent, i: number, href: string) => {
    if (reduce || !plainClick(e)) return
    e.preventDefault()
    if (leave) return
    introPlayed = true
    router.prefetch(href)
    const t0 = performance.now()
    const tick = (now: number) => {
      const lt = now - t0
      setLeave({ i, t: lt })
      if (lt < LEAVE_END) leaving.current = requestAnimationFrame(tick)
      else {
        router.push(href)
        // If the page never arrives, bring the Ring back
        setTimeout(() => setLeave(null), 6000)
      }
    }
    leaving.current = requestAnimationFrame(tick)
  }
  const spread = leave ? ease(clamp01(leave.t / SPREAD)) : 0
  const chosenFade = leave ? ease(clamp01((leave.t - SPREAD * 0.85) / LEAVE_FADE)) : 0

  // Position and opacity of ring photo i, through the opening, at rest, and while leaving
  const ringStyle = (i: number): React.CSSProperties => {
    if (intro) {
      const { circle } = introStage(t)
      const a = (ringAngle(i) * Math.PI) / 180
      const step = (w * 0.94) / ringN
      const x = mix((i - (ringN - 1) / 2) * step, ringR * Math.sin(a), circle)
      const y = mix(0, -ringR * Math.cos(a), circle)
      return {
        transform: `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(half(ringAngle(i)) * circle).toFixed(2)}deg) scale(${mix(Math.min(1, (step - 6) / (ringThumb * ringShape(Math.max(...ringRatios)).w)), 1, circle).toFixed(3)})`,
        opacity: clamp01((t - i * 40) / 420),
      }
    }
    if (!leave) return { transform: ringSpot(i) }
    if (i === leave.i) return { transform: `${ringSpot(i)} rotate(${(-half(ringAngle(i) - rot) * spread).toFixed(2)}deg)`, opacity: 1 - chosenFade, zIndex: 2 }
    const d = wrap(i - leave.i + ringN / 2, ringN) - ringN / 2
    const away = Math.sign(d) * (9 + Math.min(Math.abs(d), 4) * 2.3) * spread
    return { transform: `translate(-50%, -50%) rotate(${(ringAngle(i) + away).toFixed(2)}deg) translateY(${(-ringR * s).toFixed(1)}px)`, opacity: 1 - spread }
  }

  // ---------- Filters (Work table and Stack)
  const cats = useMemo(() => {
    const used = new Set(projects.flatMap((x) => x.categories))
    return [...CAT_ORDER.filter((c) => used.has(c)), ...[...used].filter((c) => !CAT_ORDER.includes(c))]
  }, [projects])
  const [filter, setFilter] = useState('all')
  const inF = (x: Project | null) => filter === 'all' || !!x?.categories.includes(filter)
  const count = (c: string) => (c === 'all' ? projects.length : projects.filter((x) => x.categories.includes(c)).length)

  // ---------- Stack
  const stackAll = useMemo(() => frames(projects, projects.length || 12), [projects])
  const stackVis = stackAll.filter((f) => inF(f.project))
  const [sf, setSf] = useState(Math.floor(stackAll.length / 2))
  const maxS = Math.max(stackVis.length - 1, 0)
  // With enough photos the Stack is endless; a short filtered one has two ends
  const stackN = stackVis.length
  const stackLoops = stackN >= 6
  const inStack = (v: number) => (stackLoops ? v : clamp(v, 0, maxS))
  const f = inStack(sf)
  const [stackHov, setStackHov] = useState<number | null>(null)
  const stackPace = useRef(0) // set while the Stack moves by whole photos; 0 lets it follow a finger or drift
  const gf = useGlide(f, glide(0.13), reduce, stackPace)
  const stackFlick = useFlickSteps((dir) => {
    touched()
    stackPace.current = STACK_MS
    // It may have drifted between two photos, so go to the next one that is a real move away
    setSf((v) => inStack(dir > 0 ? Math.floor(inStack(v) + 0.15) + 1 : Math.ceil(inStack(v) - 0.15) - 1))
  }, STACK_MS, STACK_REST)
  const stackStill = () => { stackFlick.stop(); stackPace.current = 0 }
  useEffect(() => stackFlick.stop, [mode, workOpen, aboutOpen, stackFlick])
  const stackNow = stackVis[stackHov !== null && stackHov < stackN ? stackHov : stackN ? wrap(Math.round(f), stackN) : 0]?.project
  const stackH = sideways ? (h - 66) / 360 : h / 420
  const stackScale = Math.min(1, w / 370, stackH)
  const stackGap = Math.min(1, w / 650, stackH)
  const stackDrag = useDrag({
    start: () => { stackStill(); setTouching(true) },
    move: (dx) => setSf((v) => inStack(inStack(v) - dx / (290 * stackGap))),
    end: (vx) => { touched(); setTouching(false); setSf((v) => inStack(Math.round(inStack(v) - (vx * 150) / (290 * stackGap)))) },
  })

  // Left alone, the Ring turns slowly (a full turn in about 105 seconds) and the Stack passes a photo every 1.8 seconds.
  // Pointing at a photo, tabbing to one, opening a panel or zooming in holds them still.
  const covered = workOpen || aboutOpen
  const drifting = !reduce && !touching && !leave && !covered && (mode === 'ring' ? !intro && p === 0 && !hov : mode === 'stack' && stackLoops && stackHov === null)
  useEffect(() => {
    if (!drifting) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(now - last, 50)
      last = now
      if (now > quiet.current) {
        if (mode === 'ring') { ringPace.current = 0; setSpin((v) => v - (dt * 0.00344) / (ringTurned(Math.floor(v) + 1) - ringTurned(Math.floor(v)))) }
        else { stackPace.current = 0; setSf((v) => v + dt * 0.00055) }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [drifting, mode, layout]) // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- List
  const [lp, setLp] = useState(Math.floor((projects.length - 1) / 2))
  const maxL = Math.max(projects.length - 1, 0)
  const listPace = useRef(0) // set while the names move one at a time; 0 lets them follow a finger
  const glp = useGlide(lp, glide(0.14), reduce, listPace)
  // The names turn like a drum and never end, unless there are too few to go round
  const listN = projects.length
  const listLoops = listN >= 9
  const inList = (v: number, slack = 0) => (listLoops ? v : clamp(v, -slack, maxL + slack))
  const picked = listLoops ? wrap(Math.round(lp), listN) : clamp(Math.round(lp), 0, maxL)
  const current = projects[picked]
  const listStep = (dir: number) => {
    listPace.current = LIST_MS
    setLp((v) => inList(Math.round(v) + dir))
  }
  const listFlick = useFlickSteps(listStep, LIST_MS, LIST_REST)
  useEffect(() => listFlick.stop, [mode, workOpen, aboutOpen, listFlick])

  const listDrag = useDrag({
    start: () => { listFlick.stop(); listPace.current = 0; setTouching(true) },
    move: (_dx, dy) => setLp((v) => inList(v - dy / 50, 0.4)),
    end: (_vx, vy) => { setTouching(false); setLp((v) => inList(Math.round(v - (vy * 160) / 50))) },
  })
  // Names at the top and the photo at the bottom. A sideways phone is too short for that, so there they sit side by side.
  const listFont = sideways ? 44 : narrow ? 38 : Math.min(clamp(w * 0.054, 36, 84), h * 0.082)
  const listReach = listFont * 2.75 // from the middle name to the edge of the last one that shows
  const listTop = sideways ? (h - 66) / 2 : (narrow ? 44 : 20) + listReach
  const listFoot = narrow ? 66 : 62 // room for the view switch
  const listLongest = Math.max(0, ...projects.map((x) => x.client.length)) * listFont * 0.72
  const listRoom = sideways ? h - 130 : h - listTop - listReach - listFoot - 64
  const listMax = sideways ? clamp(w / 2 - 48 - listLongest / 2, 190, 420) : Math.min(w - 32, 720)
  // Arrow keys turn the names
  useEffect(() => {
    if (mode !== 'list' || covered) return
    const onKey = (e: KeyboardEvent) => {
      const dir = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
      if (!dir || e.metaKey || e.ctrlKey || e.altKey) return
      e.preventDefault()
      listFlick.stop()
      listStep(dir)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [mode, covered, listLoops, maxL]) // eslint-disable-line react-hooks/exhaustive-deps
  const listPhoto = Math.round(clamp(listRoom * ratio(current?.cover), 60, listMax))

  // ---------- Polaroids
  const pols = polaroids.length ? polaroids : []
  const N = pols.length
  const polRest = Math.floor(N * 0.4)
  const [pf, setPf] = useState(polRest)
  const [pol, setPol] = useState(-1)
  const gpf = useGlide(pf, glide(0.12), reduce)
  const [polAnim, setPolAnim] = useState(false)
  const polToggle = (fn: () => void) => { setPolAnim(true); fn(); setTimeout(() => setPolAnim(false), 650) }
  const polWheel = useFrameWheel((dy) => {
    setPf((v) => {
      const nv = Math.max(-3, Math.min(v + dy / 160, N + 1))
      const end = (x: number) => x >= Math.max(N - 0.5, 1) || x <= -1.5
      if (end(nv) !== end(v)) { setPolAnim(true); setTimeout(() => setPolAnim(false), 650) }
      return nv
    })
    setPol(-1)
  }, true)
  const endHi = Math.max(N - 0.5, 1)
  const polAll = N > 0 && (pf >= endHi || pf <= -1.5)
  const polScale = sideways ? Math.min(0.85, (h - 66) / 330) : phone ? Math.min(1.25, w / 330, h / 520) : polAll ? 1 : clamp(Math.min(w / 950, h / 560), 1, 1.6)
  const polTop = sideways ? '38%' : '48%'
  const polCentred = w < 1100 // no room to park an open Polaroid at the side
  const polOpen = pol >= 0 ? pols[pol] : undefined
  const polTall = 150 / ratio(polOpen?.image, polOpen?.image ? 0.8 : 150 / 172)
  const polZoom = polCentred ? clamp(Math.min((w * 0.82) / (188 * polScale), (h * (sideways ? 0.42 : 0.5)) / (polTall * 1.25 * polScale)), 0.6, 1.8) : 1.45
  const polDrag = useDrag({
    start: () => { if (!polAll) { setTouching(true); setPol(-1); setPolAnim(false) } },
    move: (dx) => { if (!polAll) setPf((v) => clamp(v - dx / (245 * polScale), 0, Math.max(N - 1, 0))) },
    end: (vx) => { setTouching(false); if (!polAll) setPf((v) => clamp(Math.round(v - (vx * 180) / (245 * polScale)), 0, Math.max(N - 1, 0))) },
  })
  const cols = Math.ceil(Math.sqrt(N * 1.25)) || 1
  const rows = Math.ceil(N / cols) || 1
  const gap = Math.min(260, (w - 48) / cols, (h - 130) / (rows * 1.06))
  // How far left of centre a pulled-out Polaroid lands, kept inside the stage
  const pulled = Math.max(0, Math.min(525, w / 2 - 24 - 136 * polScale))

  // ---------- Work table hover
  const [wh, setWh] = useState<string | null>(null)

  const switchTo = (m: Mode) => {
    if (m === 'ring' && mode === 'ring' && !workOpen && !sideways) setP(0) // Ring again: back to the whole circle
    if (m !== mode && !reduce) { setWas(mode); setSwapped(true) }
    setHov(null)
    setStackHov(null)
    setMode(m)
    setWorkOpen(false)
    if (aboutCovers) setAboutOpen(false)
    window.history.replaceState(null, '', m === 'ring' ? '/' : `/?view=${m}`)
  }

  // The line under the chosen view slides to the next one
  const switchRef = useRef<HTMLElement>(null)
  const [mark, setMark] = useState<{ x: number; w: number } | null>(null)
  const shownMode = workOpen || (aboutCovers && aboutOpen) ? null : mode
  useLayoutEffect(() => {
    const place = () => {
      const b = switchRef.current?.querySelector<HTMLElement>('[aria-pressed="true"]')
      if (!b) { setMark(null); return }
      const pad = parseFloat(getComputedStyle(b).paddingLeft)
      setMark({ x: b.offsetLeft + pad, w: b.offsetWidth - pad * 2 })
    }
    place()
    document.fonts?.ready.then(place)
  }, [shownMode, w])

  const views: [Mode, string][] = [
    ['ring', L.ring],
    ['stack', L.stack],
    ['list', L.list],
    ['polaroid', L.polaroid],
  ]

  return (
    <div className="shell">
      <Bars
        settings={settings}
        workOpen={workOpen}
        aboutOpen={aboutOpen}
        onWork={() => { setWorkOpen(!workOpen); setWh(null); if (aboutCovers) setAboutOpen(false) }}
        onAbout={() => { setAboutOpen(!aboutOpen); if (aboutCovers) setWorkOpen(false) }}
      />

      <main className="stage">
        <section ref={stageRef} className={ready ? undefined : 'measuring'} aria-label="Work" style={{ flex: '1 1 auto', minWidth: 0, position: 'relative', overflow: 'hidden' }}>
          <h1 className="sr-only">{settings.name}, {settings.roleLine}</h1>
          {/* Work covers the views, so keep them out of keyboard and screen reader reach */}
          <div inert={workOpen || (aboutCovers && aboutOpen)}>
          {/* RING */}
          {(mode === 'ring' || was === 'ring') && (
            <div className={viewClass('ring')} inert={mode !== 'ring'} onWheel={ringWheel} {...ringDrag} style={intro ? { perspective: 1400, perspectiveOrigin: `50% ${ringTop}` } : undefined}>
              <noscript><style>{'.ring a{opacity:1!important}'}</style></noscript>
              <div className="ring" ref={ringRef} style={{ top: ringTop, '--grow': z < 0.5 ? 1.18 : 1.03, willChange: !intro && !drifting && gp === p && gspin === spin ? 'auto' : 'transform', transform: intro ? `rotateX(${introStage(t).tilt.toFixed(2)}deg)` : `translateY(${(ringR * s * z).toFixed(1)}px) rotate(${(-rot).toFixed(2)}deg)` } as React.CSSProperties}>
                {ringFrames.map((fr, i) => !fr.project ? (
                  <span key={fr.key} className="ph ring-empty" aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, ...ringBlank, ...ringStyle(i) }} />
                ) : (
                  <Link
                    key={fr.key}
                    href={`/work/${fr.project.slug}`}
                    aria-label={`${fr.project.client}, ${fr.project.title}`}
                    prefetch={hov === fr.project ? true : null}
                    onClick={(e) => openProject(e, i, `/work/${fr.project!.slug}`)}
                    onMouseEnter={() => setHov(fr.project)}
                    onMouseLeave={() => setHov(null)}
                    onFocus={() => setHov(fr.project)}
                    onBlur={() => setHov(null)}
                    style={ringStyle(i)}
                  >
                    {fr.img ? (
                      <img src={src(fr.img, ringWidth(i))} alt="" width={fr.img.width} height={fr.img.height} decoding="async" draggable={false} className="ring-shadow" style={{ width: ringThumb * s * ringShape(ringRatios[i]).w, height: 'auto' }} />
                    ) : (
                      <span className="ph ring-shadow" style={ringBlank}>{String(i + 1).padStart(2, '0')}</span>
                    )}
                  </Link>
                ))}
              </div>
              <p className="ring-centre" style={{ top: ringTop, opacity: z < 0.15 && ringR > 90 ? (intro ? introStage(t).text : 1 - chosenFade) : 0, transition: intro || leave ? 'none' : undefined }}>
                {phone && spun && atTop?.project ? <>{atTop.project.client}<br /><span className="muted">{atTop.project.title}</span></> : hov && !phone ? `${hov.client}, ${hov.title}` : settings.tagline}
              </p>
              <svg className="hint" width="44" height="28" viewBox="0 0 44 28" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true" style={{ opacity: intro || p > 0 || leave ? 0 : 1 }}>
                <rect x="1" y="1" width="16" height="26" rx="8" />
                <circle className="dotted" cx="9" cy="9" r="1.9" fill="currentColor" stroke="none" />
                <g className="chev"><path d="M29 14l4-4 4 4" /><path d="M29 19l4-4 4 4" /></g>
              </svg>
              <div className="zoom">
                <button type="button" aria-label="Zoom out" onClick={() => zoomOut()}>
                  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6h8" stroke="currentColor" strokeWidth="1.4" /></svg>
                </button>
                <button type="button" aria-label="Zoom in and turn" onClick={() => zoomIn()}>
                  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6h8M6 2v8" stroke="currentColor" strokeWidth="1.4" /></svg>
                </button>
              </div>
              <div className="track" aria-hidden="true" style={{ opacity: z }}><i style={{ top: `${(wrap(gspin, ringN) / ringN) * 82}%`, transition: 'none' }} /></div>
              {atTop?.project && (
                <div className="ring-caption" style={{ opacity: z > 0.98 && !chosenFade ? 1 : 0 }}>
                  <span className="muted">{[atTop.project.client, atTop.project.year].filter(Boolean).join(', ')}</span>
                  <span>{atTop.project.title}.</span>
                </div>
              )}
            </div>
          )}

          {/* STACK */}
          {(mode === 'stack' || was === 'stack') && (
            <div className={viewClass('stack')} inert={mode !== 'stack'} onWheel={(e) => { touched(); stackFlick.wheel(e) }} {...stackDrag}>
              {stackNow && (
                <div className="stack-now">
                  <span>{stackNow.title}</span>
                  <span>{stackNow.client}</span>
                  <span className="muted">{stackNow.year}</span>
                </div>
              )}
              <div className="stack">
                {stackVis.map((fr, k) => {
                  const d = stackLoops ? wrap(k - gf + stackN / 2, stackN) - stackN / 2 : k - gf
                  const a = Math.abs(d)
                  const sg = Math.sign(d)
                  const lerp = (p0: number, p1: number, t: number) => p0 + (p1 - p0) * Math.max(0, Math.min(t, 1))
                  const x = sg * stackGap * (a <= 1 ? a * 290 : a <= 2 ? lerp(290, 440, a - 1) : 440 + (a - 2) * 24)
                  const sx = a <= 1 ? lerp(0.92, 0.78, a) : lerp(0.78, 0.62, a - 1)
                  const sc = stackScale * (a <= 1 ? lerp(1, 0.9, a) : lerp(0.9, 0.94, a - 1))
                  const style = {
                    zIndex: 100 - Math.round(a * 2),
                    // Photos fade where the loop joins, at the far ends
                    opacity: stackLoops ? clamp01(stackN / 2 - a) : 1,
                    transform: `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${(-x * 0.58).toFixed(1)}px) skewY(-24deg) scale(${(sx * sc).toFixed(3)}, ${sc.toFixed(3)})`,
                  }
                  const photo = <Photo img={fr.img} width={190} className="stack-shadow" label={fr.project?.client} />
                  return fr.project ? (
                    <FadeLink key={fr.key} href={`/work/${fr.project.slug}`} aria-label={`${fr.project.client}, ${fr.project.title}`}
                      onMouseEnter={() => { if (!phone) setStackHov(k) }}
                      onMouseLeave={() => setStackHov(null)}
                      onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) { stackStill(); setSf((v) => (stackLoops ? near(k, v, stackN) : k)); setStackHov(k) } }}
                      onBlur={() => setStackHov(null)}
                      style={style}>{photo}</FadeLink>
                  ) : (
                    <span key={fr.key} className="stack-blank" aria-hidden="true" style={style}>{photo}</span>
                  )
                })}
              </div>
              <nav className="filters" aria-label="Filter" onPointerDown={(e) => e.stopPropagation()}>
                {['all', ...cats].map((c) => (
                  <button key={c} type="button" aria-pressed={filter === c} onClick={() => { touched(); stackStill(); setFilter(c); setSf(Math.floor(count(c) / 2)) }}>
                    {c === 'all' ? 'all' : c}<sup>{count(c)}</sup>
                  </button>
                ))}
              </nav>
            </div>
          )}

          {/* LIST: each flick turns the names by one */}
          {(mode === 'list' || was === 'list') && (
            <div className={viewClass('list')} inert={mode !== 'list'} onWheel={(e) => listFlick.wheel(e)} {...listDrag} style={{ padding: 24 }}>
              <h2 className="label">Selected work</h2>
              {!projects.length && <p className="empty" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Add projects in the dashboard and they’ll appear here.</p>}
              <div className="list-names" aria-label="Projects" style={{ top: listTop, perspective: sideways ? undefined : 900 }}>
                {projects.map((x, i) => {
                  const d = listLoops ? near(i, glp, listN) - glp : i - glp
                  const ad = Math.abs(d)
                  const y = Math.sign(d) * (sideways ? (ad <= 1 ? ad * 50 : 50 + (ad - 1) * 36 - Math.max(0, ad - 3) * 10) : Math.sin(Math.min(ad * 0.34, 1.4)) * listFont * 2.96)
                  const sc = sideways ? Math.max(0.27, 1 - 0.3 * ad) : 1 - Math.min(ad, 4) * 0.07
                  const shade = Math.round(17 + Math.min(ad, 1) * (sideways ? 90 : 170))
                  const style: React.CSSProperties = {
                    position: 'absolute',
                    left: '50%',
                    top: 0,
                    whiteSpace: 'nowrap',
                    fontSize: Math.min(listFont, (w - 40) / (x.client.length * 0.8)),
                    color: `rgb(${shade},${shade},${shade})`,
                    opacity: sideways ? clamp01(2.5 - 1.5 * ad) : clamp01(1 - (ad - 2.3) / 1.2),
                    visibility: ad > (sideways ? 1.7 : 3.6) ? 'hidden' : undefined,
                    transform: `translate(-50%, -50%) translateY(${y.toFixed(1)}px)${sideways ? '' : ` rotateX(${(-d * 17).toFixed(1)}deg)`} scale(${sc.toFixed(3)})`,
                  }
                  return i === picked ? (
                    <FadeLink key={x._id} href={`/work/${x.slug}`} style={style}>{x.client}</FadeLink>
                  ) : (
                    <button key={x._id} type="button" onClick={() => { listFlick.stop(); listPace.current = 0; setLp((v) => (listLoops ? near(i, Math.round(v), listN) : i)) }} style={style}>{x.client}</button>
                  )
                })}
              </div>
              {current && (
                <FadeLink href={`/work/${current.slug}`} className={`list-preview${sideways ? ' beside' : ''}`} style={sideways ? { width: listPhoto } : { bottom: listFoot, minWidth: listPhoto }}>
                  <Photo img={current.cover} width={listPhoto} label="Preview" />
                  <span className="name">{current.title}</span>
                  <span className="muted">{current.year}</span>
                </FadeLink>
              )}
            </div>
          )}

          {/* POLAROIDS */}
          {(mode === 'polaroid' || was === 'polaroid') && (
            <div className={`${viewClass('polaroid')} pol${phone && polAll ? ' pol-all' : ''}`} inert={mode !== 'polaroid'} onWheel={phone && polAll ? undefined : polWheel} {...polDrag}>
              <p style={{ position: 'absolute', left: 24, top: 22, margin: 0 }}>{new Date().getFullYear()}</p>
              <button type="button" className="icon-btn" aria-label={polAll ? 'Back to the curve' : 'Show all Polaroids'} onClick={() => polToggle(() => { setPf(polAll ? polRest : N + 1); setPol(-1) })}>
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><circle cx="3" cy="3" r="1.4" fill="currentColor" /><circle cx="9" cy="3" r="1.4" fill="currentColor" /><circle cx="3" cy="9" r="1.4" fill="currentColor" /><circle cx="9" cy="9" r="1.4" fill="currentColor" /></svg>
              </button>
              {phone && polAll ? (
                <div className="pol-grid" onPointerDown={(e) => e.stopPropagation()}>
                  {pols.map((item, i) => (
                    <button key={item._id} type="button" aria-label={item.caption ? `Polaroid: ${item.caption}` : `Polaroid ${i + 1}`} onClick={() => { setPf(i); setPol(i) }} style={{ rotate: `${((i * 37) % 7) - 3}deg` }}>
                      {item.image ? <Photo img={item.image} sizes="33vw" className="pol-shadow" /> : <span className="pol-blank pol-shadow"><span /></span>}
                    </button>
                  ))}
                </div>
              ) : (
              <div className="pol-space" style={{ top: polTop, transform: `scale(${polScale.toFixed(3)})`, transition: reduce || !polAnim ? 'none' : 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)' }}>
                {pols.map((item, i) => {
                  const t = i - gpf
                  const th = t * 0.2
                  const R = 950
                  const x = R * Math.sin(th)
                  // Behind an open Polaroid in the centre, the rest step back so none shows through it
                  const zz = R * Math.cos(th) - R * 0.72 - (pol >= 0 && polCentred ? 150 : 0)
                  const y = -t * 30 + 60 * Math.sin(t * 0.35)
                  let tf = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${zz.toFixed(1)}px) rotateY(${(th * 57.3).toFixed(1)}deg)`
                  let zi = Math.round(2000 + zz)
                  let op = Math.abs(th) > 2.5 ? 0 : 1
                  if (polAll) {
                    const c = i % cols
                    const r = Math.floor(i / cols)
                    tf = `translate(-50%, -50%) translate3d(${((c - (cols - 1) / 2) * gap).toFixed(0)}px, ${((r - (rows - 1) / 2) * gap * 1.06 - 10).toFixed(0)}px, 0px) rotate(${((i * 37) % 7) - 3}deg) scale(${(gap / 195).toFixed(2)})`
                    zi = 2000 + i
                    op = 1
                  }
                  if (pol >= 0) op = Math.min(op, polCentred ? 0.15 : 0.9)
                  if (pol === i) {
                    tf = polCentred
                      ? `translate(-50%, -50%) translate3d(0, -20px, 200px) scale(${polZoom.toFixed(3)})`
                      : `translate(-50%, -50%) translate3d(${((-pulled * 0.7) / polScale).toFixed(1)}px, -18px, 300px) scale(1.27)`
                    zi = 3000
                    op = 1
                  }
                  return (
                    <button
                      key={item._id}
                      type="button"
                      aria-label={item.caption ? `Polaroid: ${item.caption}` : `Polaroid ${i + 1}`}
                      aria-pressed={pol === i}
                      onClick={() => polToggle(() => { setPol(pol === i ? -1 : i); if (polCentred) setPf(i) })}
                      onFocus={(e) => { if (!polAll && e.currentTarget.matches(':focus-visible')) { setPf(i); setPol(-1) } }}
                      style={{ transform: tf, zIndex: zi, opacity: op, transition: reduce || !polAnim ? 'none' : 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.4s' }}
                    >
                      {item.image ? (
                        <Photo img={item.image} width={150} zoom={3} className="pol-shadow" />
                      ) : (
                        <span className="pol-blank pol-shadow" style={{ display: 'block' }}><span /></span>
                      )}
                    </button>
                  )
                })}
              </div>
              )}
              {pol >= 0 && pols[pol]?.caption && (
                <p className="pol-cap" style={polCentred ? { left: '50%', top: `calc(${polTop} + ${(((polTall / 2) * polZoom - 20) * 1.25 * polScale + (sideways ? 18 : 30)).toFixed(0)}px)` } : { left: `calc(50% - ${pulled}px)`, top: `calc(48% + ${((polTall * 0.907 - 26) * polScale + h * 0.026 + 24).toFixed(0)}px)` }}>{pols[pol].caption}</p>
              )}
              {!N && <p className="empty" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Add Polaroids in the dashboard.</p>}
            </div>
          )}

          </div>

          {/* WORK TABLE */}
          {work.shown && (
            <div className={`work unroll${work.closing ? ' closing' : ''}`} inert={work.closing}>
              <div className="work-inner">
                <div className="chips">
                  {['all', ...cats].map((c) => (
                    <button key={c} type="button" aria-pressed={filter === c} onClick={() => setFilter(c)}>
                      {c === 'all' ? 'All' : cap(c)}<sup>{count(c)}</sup>
                    </button>
                  ))}
                </div>
                <div className="work-rows" onMouseLeave={() => setWh(null)}>
                <div className="work-table">
                <table className="table">
                  <thead>
                    <tr><th scope="col" style={{ width: 56 }}>#</th><th scope="col">Client</th><th scope="col">Title</th><th scope="col">Category</th><th scope="col">Year</th></tr>
                  </thead>
                  <tbody>
                    {projects.map((x, i) => inF(x) && (
                      <tr key={x._id} onMouseEnter={() => { if (!phone) setWh(x._id) }} onClick={() => { if (phone) router.push(`/work/${x.slug}`) }} style={{ color: !wh || wh === x._id ? 'var(--ink)' : '#9a9a9a' }}>
                        <td>P{String(i + 1).padStart(2, '0')}</td>
                        <td>{x.client}</td>
                        <td><FadeLink href={`/work/${x.slug}`} onFocus={() => setWh(x._id)} style={{ textDecoration: 'underline' }}>{x.title}</FadeLink></td>
                        <td>{x.categories.map(cap).join(', ')}</td>
                        <td>{x.year}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
                <div className="strip-room">
                {wh && (() => {
                  const x = projects.find((y) => y._id === wh)
                  const imgs = x ? ([x.cover, ...x.gallery].filter(Boolean) as Img[]).slice(0, 4) : []
                  return x ? (
                    <FadeLink href={`/work/${x.slug}`} className="strip" aria-label={`Open ${x.client}`}>
                      {imgs.length
                        ? imgs.map((im, k) => <img key={k} src={src(im, 600)} alt="" width={im.width} height={im.height} />)
                        : [1, 2, 3, 4].map((k) => <span key={k} className="ph">{x.client} {k}</span>)}
                    </FadeLink>
                  ) : null
                })()}
                </div>
                </div>
              </div>
            </div>
          )}

          <nav className="switch slides" aria-label="View" ref={switchRef}>
            <i className="switch-mark" aria-hidden="true" style={mark ? { transform: `translateX(${mark.x}px)`, width: mark.w } : { opacity: 0 }} />
            {views.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={mode === id && !workOpen && !(aboutCovers && aboutOpen)} onClick={() => switchTo(id)}>{label}</button>
            ))}
            <FadeLink href="/shop" className="switch-shop">{L.shop}</FadeLink>
          </nav>
        </section>

        {about.shown && (
          <aside className={`about unroll${about.closing ? ' closing' : ''}`} inert={about.closing} aria-label="About">
            {settings.information && <div><h2 className="label">Information</h2><p>{settings.information}</p></div>}
            {!!settings.disciplines.length && <div><h2 className="label">Disciplines</h2><p>{settings.disciplines.join('\n')}</p></div>}
            {!!settings.clients.length && <div><h2 className="label">Selected clients</h2><p>{settings.clients.join('\n')}</p></div>}
            {!!settings.publications.length && <div><h2 className="label">Publications</h2><p>{settings.publications.join('\n')}</p></div>}
            <div>
              <h2 className="label">Contact</h2>
              {settings.email && <p><a href={`mailto:${settings.email}`} style={{ textDecoration: 'underline' }}>{settings.email}</a></p>}
              {settings.instagram && <p><a href={settings.instagram} target="_blank" rel="noreferrer" style={{ textDecoration: 'underline' }}>Instagram</a></p>}
            </div>
            <button type="button" className="pill" onClick={() => setAboutOpen(false)}>Close</button>
          </aside>
        )}
      </main>
    </div>
  )
}
