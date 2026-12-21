'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import type { Settings } from '@/lib/data'

// The four rounded bars along the top. Phones get the name and a Menu button instead. On the home page Work and About open panels;
// on every other page they link back home with that panel open.
export default function Bars({
  settings,
  current,
  workOpen,
  aboutOpen,
  onWork,
  onAbout,
}: {
  settings: Settings
  current?: 'shop'
  workOpen?: boolean
  aboutOpen?: boolean
  onWork?: () => void
  onAbout?: () => void
}) {
  const L = settings.labels
  const [menu, setMenu] = useState(false)
  useEffect(() => {
    if (!menu) return
    const behind = document.querySelectorAll('main, footer')
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false)
    behind.forEach((el) => el.setAttribute('inert', ''))
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      behind.forEach((el) => el.removeAttribute('inert'))
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [menu])
  const pick = (fn?: () => void) => () => { setMenu(false); fn?.() }
  const panel = workOpen ? onWork : aboutOpen ? onAbout : undefined
  return (
    <header className="bars">
      <Link href="/" className="pill bar-name">
        <span className="wordmark">{settings.name}</span>
        <span className="role">{settings.roleLine}</span>
      </Link>
      {onWork ? (
        <button type="button" className="pill bar" aria-expanded={!!workOpen} onClick={onWork}>
          <span>{L.work}</span>
          <span className="plus" aria-hidden="true">{workOpen ? '−' : '+'}</span>
        </button>
      ) : (
        <Link href="/?panel=work" className="pill bar">
          <span>{L.work}</span>
          <span className="plus" aria-hidden="true">+</span>
        </Link>
      )}
      {onAbout ? (
        <button type="button" className="pill bar" aria-expanded={!!aboutOpen} onClick={onAbout}>
          <span>{L.about}</span>
          <span className="plus" aria-hidden="true">{aboutOpen ? '−' : '+'}</span>
        </button>
      ) : (
        <Link href="/?panel=about" className="pill bar">
          <span>{L.about}</span>
          <span className="plus" aria-hidden="true">+</span>
        </Link>
      )}
      <button type="button" className="pill menu-btn" aria-expanded={menu || !!panel} onClick={() => (menu ? setMenu(false) : panel ? panel() : setMenu(true))}>
        <span>{menu || panel ? 'Close' : 'Menu'}</span>
        <span className="plus" aria-hidden="true">{menu || panel ? '−' : '+'}</span>
      </button>
      {menu && (
        <nav className="menu" aria-label="Menu">
          {onWork ? <button type="button" onClick={pick(onWork)}>{L.work}</button> : <Link href="/?panel=work" onClick={pick()}>{L.work}</Link>}
          {onAbout ? <button type="button" onClick={pick(onAbout)}>{L.about}</button> : <Link href="/?panel=about" onClick={pick()}>{L.about}</Link>}
          <Link href="/shop" onClick={pick()} aria-current={current === 'shop' ? 'page' : undefined}>{L.shop}</Link>
        </nav>
      )}
      <Link href="/shop" className="pill bar" aria-current={current === 'shop' ? 'page' : undefined}>
        <span>{L.shop}</span>
        <span className="plus" aria-hidden="true">+</span>
      </Link>
    </header>
  )
}
