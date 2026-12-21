import Link from 'next/link'
import type { Settings } from '@/lib/data'

// The four rounded bars along the top. On the home page Work and About open panels;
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
      <Link href="/shop" className="pill bar" aria-current={current === 'shop' ? 'page' : undefined}>
        <span>{L.shop}</span>
        <span className="plus" aria-hidden="true">+</span>
      </Link>
    </header>
  )
}
