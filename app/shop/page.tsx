import { FadeLink as Link } from '@/components/PageFade'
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
          {(['ring', 'stack', 'list', 'polaroid'] as const).map((v) => <Link key={v} href={v === 'ring' ? '/' : `/?view=${v}`}>{L[v]}</Link>)}
          <span aria-current="page" className="switch-shop">{L.shop}</span>
        </nav>
      </main>
    </div>
  )
}
