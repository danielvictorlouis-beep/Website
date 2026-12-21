import Link from 'next/link'
import Bars from '@/components/Bars'
import ShopGrid from '@/components/ShopGrid'
import { getProducts, getSettings } from '@/lib/data'

export const revalidate = 60
export const metadata = { title: 'Shop' }

export default async function ShopPage() {
  const [settings, products] = await Promise.all([getSettings(), getProducts()])
  const L = settings.labels
  return (
    <div className="shell">
      <Bars settings={settings} current="shop" />
      <main className="stage">
        <ShopGrid products={products} label={L.shop} />
        <nav className="switch" aria-label="View">
          {[L.ring, L.stack, L.list, L.polaroid].map((l) => <Link key={l} href="/">{l}</Link>)}
          <span aria-current="page">{L.shop}</span>
        </nav>
      </main>
    </div>
  )
}
