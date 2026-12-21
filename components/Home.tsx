'use client'

import Link from 'next/link'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Polaroid, Project, Settings, Img } from '@/lib/data'
import { src, ratio } from '@/lib/img'
import Bars from './Bars'
import Photo from './Photo'

type Mode = 'ring' | 'stack' | 'list' | 'polaroid'
type Frame = { img: Img | null; project: Project | null; key: string }

const CAT_LABEL: Record<string, string> = {
  photography: 'Photography', production: 'Production', editorial: 'Editorial', campaign: 'Campaign', music: 'Music', film: 'Film',
}
const cap = (c: string) => CAT_LABEL[c] || c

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

// Spreads project photos round-robin into a fixed number of frames.
function frames(projects: Project[], n: number): Frame[] {
  const pools = projects.map((p) => [p.cover, ...p.gallery].filter(Boolean) as Img[])
  const out: Frame[] = []
  if (!projects.length) return Array.from({ length: n }, (_, i) => ({ img: null, project: null, key: 'e' + i }))
  let round = 0
  while (out.length < n) {
    let added = false
    projects.forEach((p, i) => {
      if (out.length >= n) return
      const pool = pools[i]
      const img = pool.length ? pool[round % pool.length] : null
      if (round < Math.max(pool.length, 1) || out.length < n) {
        out.push({ img, project: p, key: `${p._id}-${round}` })
        added = true
      }
    })
    round++
    if (!added || round > 200) break
  }
  return out.slice(0, n)
}

// Eases a value toward its target on every screen refresh (no CSS transitions to fight).
function useGlide(target: number, k = 0.14, instant = false) {
  const [v, setV] = useState(target)
  const cur = useRef(target)
  const tgt = useRef(target)
  const raf = useRef<number | null>(null)
  tgt.current = target
  useEffect(() => {
    const tick = () => {
      const d = tgt.current - cur.current
      if (instant || Math.abs(d) < 0.0005) {
        cur.current = tgt.current
        setV(tgt.current)
        raf.current = null
        return
      }
      cur.current += d * k
      setV(cur.current)
      raf.current = requestAnimationFrame(tick)
    }
    if (!raf.current) raf.current = requestAnimationFrame(tick)
  }, [target, k, instant])
  useEffect(() => () => { if (raf.current) cancelAnimationFrame(raf.current) }, [])
  return v
}

// Measures the stage so the views can fit shorter screens. Zero until measured.
function useSize() {
  const ref = useRef<HTMLElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, size] as const
}

// Collects wheel movement and applies it once per screen refresh, so a fast
// trackpad doesn't trigger dozens of redraws a second.
function useFrameWheel(apply: (dy: number) => void) {
  const pending = useRef(0)
  const raf = useRef<number | null>(null)
  const fn = useRef(apply)
  fn.current = apply
  useEffect(() => () => { if (raf.current) cancelAnimationFrame(raf.current) }, [])
  return (e: React.WheelEvent) => {
    pending.current += e.deltaY
    if (raf.current) return
    raf.current = requestAnimationFrame(() => {
      raf.current = null
      const dy = pending.current
      pending.current = 0
      if (dy) fn.current(dy)
    })
  }
}

// Steps one item per wheel gesture (for Stack and List).
function useStepper() {
  const acc = useRef(0)
  const last = useRef(0)
  return (e: React.WheelEvent, fn: (dir: number) => void) => {
    acc.current += e.deltaY
    const now = Date.now()
    if (Math.abs(acc.current) < 40 || now - last.current < 120) return
    last.current = now
    fn(acc.current > 0 ? 1 : -1)
    acc.current = 0
  }
}

// Where photo i sits on the ring: centred on its spoke, standing on the circle.
const ringSpot = (i: number) => `translate(-50%, -50%) rotate(${i * 15}deg) translateY(-270px) translateY(-50%)`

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
  const step = useStepper()
  const [stage, { w: stageW, h: stageH }] = useSize()

  const [mode, setMode] = useState<Mode>(initialView || 'ring')
  const [workOpen, setWorkOpen] = useState(initialPanel === 'work')
  const [aboutOpen, setAboutOpen] = useState(initialPanel === 'about')

  // Escape closes the open panel
  useEffect(() => {
    if (!workOpen && !aboutOpen) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setWorkOpen(false); setAboutOpen(false) } }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [workOpen, aboutOpen])

  // ---------- Ring
  const ringFrames = useMemo(() => frames(projects, 24), [projects])
  const [p, setP] = useState(0)
  const [hov, setHov] = useState<Project | null>(null)
  const gp = useGlide(p, 0.12, reduce)
  const z = Math.min(gp, 1)
  // At rest the whole circle (270 radius plus photos) fits between the top edge and the view switch
  const fit = stageH ? Math.min(1, (stageH * 0.48 - 12) / 332, (stageH * 0.52 - 64) / 332) : 1
  const s = (1 + z * 2.6) * (fit + (1 - fit) * z)
  const rot = Math.max(gp - 1, 0) * 15
  const step15 = Math.round(rot / 15)
  const atTop = ringFrames[((step15 % 24) + 24) % 24]
  const clampP = (v: number) => setP(Math.max(0, Math.min(v, 1 + 24 * 3)))
  const ringSettle = useRef<ReturnType<typeof setTimeout> | null>(null)
  const ringWheel = useFrameWheel((dy) => {
    setP((v) => Math.max(0, Math.min(v + (v < 1 ? dy / 500 : dy / 220), 1 + 24 * 3)))
    if (ringSettle.current) clearTimeout(ringSettle.current)
    ringSettle.current = setTimeout(() => setP((v) => (v > 1 ? Math.round(v) : v > 0.6 ? 1 : v < 0.15 ? 0 : v)), 180)
  })

  // ---------- Filters (Work table and Stack)
  const cats = useMemo(() => Array.from(new Set(projects.flatMap((x) => x.categories))), [projects])
  const [filter, setFilter] = useState('all')
  const inF = (x: Project | null) => filter === 'all' || !!x?.categories.includes(filter)
  const count = (c: string) => (c === 'all' ? projects.length : projects.filter((x) => x.categories.includes(c)).length)

  // ---------- Stack
  const stackAll = useMemo(() => frames(projects, Math.min(Math.max(projects.reduce((n, x) => n + 1 + x.gallery.length, 0), 12), 40)), [projects])
  const stackVis = stackAll.filter((f) => inF(f.project))
  const [sf, setSf] = useState(Math.floor(stackAll.length / 2))
  const f = Math.max(0, Math.min(sf, stackVis.length - 1))
  const gf = useGlide(f, 0.13, reduce)
  const stackNow = stackVis[f]?.project

  // ---------- List
  const [lp, setLp] = useState(0)
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null)
  const maxL = Math.max(projects.length - 1, 0)
  const glp = useGlide(lp, 0.14, reduce)
  const picked = Math.max(0, Math.min(Math.round(lp), maxL))
  const current = projects[picked]
  const listWheelFrame = useFrameWheel((dy) => listWheel(dy))
  function listWheel(dy: number) {
    setLp((v) => Math.max(-0.4, Math.min(v + dy / 260, maxL + 0.4)))
    if (settle.current) clearTimeout(settle.current)
    settle.current = setTimeout(() => setLp((v) => Math.max(0, Math.min(Math.round(v), maxL))), 160)
  }

  // ---------- Polaroids
  const pols = polaroids.length ? polaroids : []
  const N = pols.length
  const [pf, setPf] = useState(Math.floor(N / 2))
  const [pol, setPol] = useState(-1)
  const gpf = useGlide(pf, 0.12, reduce)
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
  })
  const endHi = Math.max(N - 0.5, 1)
  const polAll = N > 0 && (pf >= endHi || pf <= -1.5)
  const cols = Math.ceil(Math.sqrt(N * 1.6)) || 1
  const rows = Math.ceil(N / cols) || 1
  const gap = Math.min(168, 1100 / cols, stageW ? (stageW - 48) / cols : 168, stageH ? (stageH - 130) / (rows * 1.06) : 168)
  // How far left of centre a pulled-out Polaroid lands, kept inside the stage
  const pulled = stageW ? Math.max(0, Math.min(525, stageW / 2 - 160)) : 525

  // ---------- Work table hover
  const [wh, setWh] = useState<string | null>(null)

  const switchTo = (m: Mode) => {
    setMode(m)
    setWorkOpen(false)
  }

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
        onWork={() => { setWorkOpen(!workOpen); setWh(null) }}
        onAbout={() => setAboutOpen(!aboutOpen)}
      />

      <main className="stage">
        <section ref={stage} aria-label="Work" style={{ flex: '1 1 auto', minWidth: 0, position: 'relative', overflow: 'hidden' }}>
          <h1 className="sr-only">{settings.name}, {settings.roleLine}</h1>
          {/* The Work panel covers the views, so keep them out of keyboard and screen reader reach */}
          <div inert={workOpen}>
          {/* RING */}
          {mode === 'ring' && (
            <div className="view" onWheel={ringWheel}>
              <div className="ring" style={{ willChange: gp === p ? 'auto' : 'transform', transform: `translateY(${(270 * s * z).toFixed(1)}px) scale(${s.toFixed(3)}) rotate(${(-rot).toFixed(2)}deg)` }}>
                {ringFrames.map((fr, i) => !fr.project ? (
                  <span key={fr.key} className="ph" aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, width: 46, height: 58, fontSize: 6, transform: ringSpot(i) }}>{String(i + 1).padStart(2, '0')}</span>
                ) : (
                  <Link
                    key={fr.key}
                    href={`/work/${fr.project.slug}`}
                    aria-label={`${fr.project.client}, ${fr.project.title}`}
                    onMouseEnter={() => setHov(fr.project)}
                    onMouseLeave={() => setHov(null)}
                    onFocus={() => setHov(fr.project)}
                    onBlur={() => setHov(null)}
                    style={{ transform: ringSpot(i) }}
                  >
                    {fr.img ? (
                      <img src={src(fr.img, 480)} alt="" width={46} height={Math.round(46 / ratio(fr.img))} decoding="async" style={{ width: 46, height: 'auto' }} />
                    ) : (
                      <span className="ph" style={{ width: 46, height: 58, fontSize: 6 }}>{String(i + 1).padStart(2, '0')}</span>
                    )}
                  </Link>
                ))}
              </div>
              <p className="ring-centre" style={{ opacity: z < 0.15 ? 1 : 0 }}>
                {hov ? `${hov.client}, ${hov.title}` : settings.tagline}
              </p>
              <div className="zoom">
                <button type="button" aria-label="Zoom out" onClick={() => clampP(p > 1 ? Math.round(p) - 1 : 0)}>
                  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6h8" stroke="currentColor" strokeWidth="1.4" /></svg>
                </button>
                <button type="button" aria-label="Zoom in and turn" onClick={() => clampP(p < 1 ? 1 : Math.round(p) + 1)}>
                  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6h8M6 2v8" stroke="currentColor" strokeWidth="1.4" /></svg>
                </button>
              </div>
              <div className="track" aria-hidden="true"><i style={{ top: `${Math.min(gp / 8, 1) * 82}%`, transition: 'none' }} /></div>
              {atTop?.project && (
                <div className="ring-caption" style={{ opacity: z >= 1 ? 1 : 0 }}>
                  <span className="muted">{[atTop.project.client, atTop.project.year].filter(Boolean).join(', ')}</span>
                  <span>{atTop.project.title}.</span>
                </div>
              )}
            </div>
          )}

          {/* STACK */}
          {mode === 'stack' && (
            <div className="view" onWheel={(e) => step(e, (d) => setSf(Math.max(0, Math.min(f + d, stackVis.length - 1))))}>
              {stackNow && (
                <div className="stack-now">
                  <span>{stackNow.title}</span>
                  <span>{stackNow.client}</span>
                  <span className="muted">{stackNow.year}</span>
                </div>
              )}
              <div className="stack">
                {stackVis.map((fr, k) => {
                  const d = k - gf
                  const a = Math.abs(d)
                  const sg = Math.sign(d)
                  const lerp = (p0: number, p1: number, t: number) => p0 + (p1 - p0) * Math.max(0, Math.min(t, 1))
                  const x = sg * (a <= 1 ? a * 290 : a <= 2 ? lerp(290, 440, a - 1) : 440 + (a - 2) * 24)
                  const sx = a <= 1 ? lerp(0.92, 0.78, a) : lerp(0.78, 0.62, a - 1)
                  const sc = a <= 1 ? lerp(1, 0.9, a) : lerp(0.9, 0.94, a - 1)
                  const style = {
                    zIndex: 100 - Math.round(a * 2),
                    transform: `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${(-x * 0.58).toFixed(1)}px) skewY(-24deg) scale(${(sx * sc).toFixed(3)}, ${sc.toFixed(3)})`,
                  }
                  const photo = <Photo img={fr.img} width={190} className="frame-shadow" label={fr.project?.client} />
                  return fr.project ? (
                    <Link key={fr.key} href={`/work/${fr.project.slug}`} aria-label={`${fr.project.client}, ${fr.project.title}`} onFocus={() => setSf(k)} style={style}>{photo}</Link>
                  ) : (
                    <span key={fr.key} className="stack-blank" aria-hidden="true" style={style}>{photo}</span>
                  )
                })}
              </div>
              <nav className="filters" aria-label="Filter">
                {['all', ...cats].map((c) => (
                  <button key={c} type="button" aria-pressed={filter === c} onClick={() => { setFilter(c); setSf(0) }}>
                    {c === 'all' ? 'all' : c}<sup>{count(c)}</sup>
                  </button>
                ))}
              </nav>
            </div>
          )}

          {/* LIST: names glide continuously with the scroll, then settle on the nearest one */}
          {mode === 'list' && (
            <div className="view" onWheel={listWheelFrame} style={{ padding: 24 }}>
              <h2 className="label">Selected work</h2>
              {!projects.length && <p className="empty" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Add projects in the dashboard and they’ll appear here.</p>}
              <div className="list-names" aria-label="Projects">
                {projects.map((x, i) => {
                  const d = i - glp
                  const ad = Math.abs(d)
                  const y = Math.sign(d) * (ad <= 1 ? ad * 50 : 50 + (ad - 1) * 36 - Math.max(0, ad - 3) * 10)
                  const sc = Math.max(0.27, 1 - 0.3 * ad)
                  const shade = Math.round(17 + Math.min(ad, 1) * 90)
                  const style: React.CSSProperties = {
                    position: 'absolute',
                    left: '50%',
                    top: 0,
                    whiteSpace: 'nowrap',
                    fontSize: 44,
                    color: `rgb(${shade},${shade},${shade})`,
                    opacity: ad > 5 ? 0 : 1,
                    transform: `translate(-50%, -50%) translateY(${y.toFixed(1)}px) scale(${sc.toFixed(3)})`,
                  }
                  return i === picked ? (
                    <Link key={x._id} href={`/work/${x.slug}`} style={style}>{x.client}</Link>
                  ) : (
                    <button key={x._id} type="button" onClick={() => setLp(i)} style={style}>{x.client}</button>
                  )
                })}
              </div>
              {current && (
                <Link href={`/work/${current.slug}`} className="list-preview">
                  <Photo img={current.cover} width={190} label="Preview" />
                  <span className="name">{current.title}</span>
                  <span className="muted">{current.year}</span>
                </Link>
              )}
            </div>
          )}

          {/* POLAROIDS */}
          {mode === 'polaroid' && (
            <div className="view pol" onWheel={polWheel}>
              <p style={{ position: 'absolute', left: 24, top: 22, margin: 0 }}>{new Date().getFullYear()}</p>
              <button type="button" className="icon-btn" aria-label={polAll ? 'Back to the curve' : 'Show all Polaroids'} onClick={() => polToggle(() => { setPf(polAll ? Math.floor(N / 2) : N + 1); setPol(-1) })}>
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><circle cx="3" cy="3" r="1.4" fill="currentColor" /><circle cx="9" cy="3" r="1.4" fill="currentColor" /><circle cx="3" cy="9" r="1.4" fill="currentColor" /><circle cx="9" cy="9" r="1.4" fill="currentColor" /></svg>
              </button>
              <div className="pol-space">
                {pols.map((item, i) => {
                  const t = i - gpf
                  const th = t * 0.2
                  const R = 950
                  const x = R * Math.sin(th)
                  const zz = R * Math.cos(th) - R * 0.72
                  const y = -t * 30 + 60 * Math.sin(t * 0.35)
                  let tf = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${zz.toFixed(1)}px) rotateY(${(th * 57.3).toFixed(1)}deg)`
                  let zi = Math.round(2000 + zz)
                  let op = Math.abs(th) > 2.5 ? 0 : 1
                  if (polAll) {
                    const c = i % cols
                    const r = Math.floor(i / cols)
                    tf = `translate(-50%, -50%) translate3d(${((c - (cols - 1) / 2) * gap).toFixed(0)}px, ${((r - (rows - 1) / 2) * gap * 1.06 - 10).toFixed(0)}px, 0px) rotate(${((i * 37) % 7) - 3}deg) scale(${Math.min(0.86, gap / 175).toFixed(2)})`
                    zi = 2000 + i
                    op = 1
                  }
                  if (pol === i) {
                    tf = `translate(-50%, -50%) translate3d(${(-pulled * 0.7).toFixed(1)}px, -18px, 300px) scale(1.27)`
                    zi = 3000
                    op = 1
                  }
                  return (
                    <button
                      key={item._id}
                      type="button"
                      aria-label={item.caption ? `Polaroid: ${item.caption}` : `Polaroid ${i + 1}`}
                      aria-pressed={pol === i}
                      onClick={() => polToggle(() => setPol(pol === i ? -1 : i))}
                      onFocus={(e) => { if (!polAll && e.currentTarget.matches(':focus-visible')) { setPf(i); setPol(-1) } }}
                      style={{ transform: tf, zIndex: zi, opacity: op, transition: reduce || !polAnim ? 'none' : 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.4s' }}
                    >
                      {item.image ? (
                        <Photo img={item.image} width={150} zoom={1.8} className="frame-shadow" />
                      ) : (
                        <span className="pol-blank frame-shadow" style={{ display: 'block' }}><span /></span>
                      )}
                    </button>
                  )
                })}
              </div>
              {pol >= 0 && pols[pol]?.caption && (
                <p className="pol-cap" style={{ left: `calc(50% - ${pulled}px)`, top: 'calc(48% + 215px)' }}>{pols[pol].caption}</p>
              )}
              {!N && <p className="empty" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Add Polaroids in the dashboard.</p>}
            </div>
          )}

          </div>

          {/* WORK TABLE */}
          {workOpen && (
            <div className="work">
              <div className="work-inner">
                <div className="chips">
                  {['all', ...cats].map((c) => (
                    <button key={c} type="button" aria-pressed={filter === c} onClick={() => setFilter(c)}>
                      {c === 'all' ? 'All' : cap(c)}<sup>{count(c)}</sup>
                    </button>
                  ))}
                </div>
                <div className="work-rows" onMouseLeave={() => setWh(null)}>
                <table className="table">
                  <thead>
                    <tr><th scope="col" style={{ width: 56 }}>#</th><th scope="col">Client</th><th scope="col">Title</th><th scope="col">Category</th><th scope="col">Year</th></tr>
                  </thead>
                  <tbody>
                    {projects.map((x, i) => inF(x) && (
                      <tr key={x._id} onMouseEnter={() => setWh(x._id)} style={{ color: !wh || wh === x._id ? 'var(--ink)' : 'var(--muted)' }}>
                        <td>P{String(i + 1).padStart(2, '0')}</td>
                        <td>{x.client}</td>
                        <td><Link href={`/work/${x.slug}`} onFocus={() => setWh(x._id)} style={{ textDecoration: 'underline' }}>{x.title}</Link></td>
                        <td>{x.categories.map(cap).join(', ')}</td>
                        <td>{x.year}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {wh && (() => {
                  const x = projects.find((y) => y._id === wh)
                  const imgs = x ? ([x.cover, ...x.gallery].filter(Boolean) as Img[]).slice(0, 4) : []
                  return x && imgs.length ? (
                    <Link href={`/work/${x.slug}`} className="strip" aria-label={`Open ${x.client}`}>
                      {imgs.map((im, k) => <img key={k} src={src(im, 600)} alt="" width={im.width} height={im.height} />)}
                    </Link>
                  ) : null
                })()}
                </div>
              </div>
            </div>
          )}

          <nav className="switch" aria-label="View">
            {views.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={mode === id && !workOpen} onClick={() => switchTo(id)}>{label}</button>
            ))}
            <Link href="/shop">{L.shop}</Link>
          </nav>
        </section>

        {aboutOpen && (
          <aside className="about" aria-label="About">
            {settings.information && <div><h2 className="label">Information</h2><p>{settings.information}</p></div>}
            {!!settings.disciplines.length && <div><h2 className="label">Disciplines</h2><p>{settings.disciplines.join('\n')}</p></div>}
            {!!settings.clients.length && <div><h2 className="label">Selected clients</h2><p>{settings.clients.join('\n')}</p></div>}
            {!!settings.publications.length && <div><h2 className="label">Publications</h2><p>{settings.publications.join('\n')}</p></div>}
            <div>
              <h2 className="label">Contact</h2>
              {settings.email && <p><a href={`mailto:${settings.email}`} style={{ textDecoration: 'underline' }}>{settings.email}</a></p>}
              {settings.instagram && <p><a href={settings.instagram} target="_blank" rel="noreferrer" style={{ textDecoration: 'underline' }}>Instagram</a></p>}
            </div>
            <button type="button" className="pill" onClick={() => setAboutOpen(false)} style={{ alignSelf: 'flex-start' }}>Close</button>
          </aside>
        )}
      </main>
    </div>
  )
}
