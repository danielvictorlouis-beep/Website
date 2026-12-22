import { FadeLink as Link } from '@/components/PageFade'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import Bars from '@/components/Bars'
import Gallery from '@/components/Gallery'
import ProductBuy from '@/components/ProductBuy'
import { getProduct, getProducts, getSettings } from '@/lib/data'

export const revalidate = 60

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ slug?: string }> }): Promise<Metadata> {
  const p = await getProduct((await searchParams).slug || '')
  if (!p) return {}
  return {
    title: p.name,
    description: p.description,
    openGraph: p.images[0] ? { images: [{ url: `${p.images[0].url}?w=1200&fit=max&auto=format` }] } : undefined,
  }
}

export default async function ProductPage({ searchParams }: { searchParams: Promise<{ slug?: string }> }) {
  const slug = (await searchParams).slug || ''
  const [settings, product, all] = await Promise.all([getSettings(), getProduct(slug), getProducts()])
  if (!product) notFound()
  const i = all.findIndex((p) => p.slug === slug)
  const next = all.length > 1 ? all[(i + 1) % all.length] : null
  const rows: [string, string | undefined][] = [
    ['Product', product.name],
    ['Category', product.category],
    ['Price', product.price],
    ['Format', product.format],
    ['Edition', product.edition],
    ['Status', product.status],
  ]
  return (
    <div className="page">
      <Bars settings={settings} current="shop" />
      <main className="detail">
        <div className="detail-left">
          <div className="row">
            <h1 className="pill">{product.name}</h1>
            <Link href="/shop" className="pill">
              <span>Back to {settings.labels.shop}</span>
              <svg width="8" height="10" viewBox="0 0 8 10" aria-hidden="true"><path d="M7 0v10L0 5z" fill="currentColor" opacity=".55" /></svg>
            </Link>
          </div>
          <section className="card" aria-label="Product details">
            <h2 className="label" style={{ paddingBottom: 8, borderBottom: '1px solid var(--line)' }}>Information</h2>
            <dl className="narrow">
              {rows.filter(([, v]) => v).map(([k, v]) => (
                <div key={k} style={{ display: 'contents' }}><dt>{k}:</dt><dd>{v}</dd></div>
              ))}
            </dl>
            {product.description && (
              <>
                <h2 className="label" style={{ marginTop: 10, paddingBottom: 8, borderBottom: '1px solid var(--line)' }}>Description</h2>
                <p>{product.description}</p>
              </>
            )}
            <ProductBuy sizes={product.sizes} status={product.status} buyUrl={product.buyUrl} />
          </section>
        </div>
        <div className="detail-right">
          <Gallery images={product.images} label={product.name} lead />
        </div>
      </main>
      {next && (
        <footer className="next">
          <Link href={`/shop/${next.slug}`}>Next: {next.name}</Link>
        </footer>
      )}
    </div>
  )
}
