'use client'

import { FadeLink as Link } from './PageFade'
import { useState } from 'react'
import type { Product } from '@/lib/data'
import Photo from './Photo'

export default function ShopGrid({ products, label }: { products: Product[]; label: string }) {
  const cats = Array.from(new Set(products.map((p) => p.category).filter(Boolean))) as string[]
  const [cat, setCat] = useState('All')
  const shown = products.filter((p) => cat === 'All' || p.category === cat)
  return (
    <div className="shop-scroll">
      <div className="shop-head">
        <h1 className="label">{label}</h1>
        <div className="chips">
          {['All', ...cats].map((c) => (
            <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}>
              {c}<sup>{c === 'All' ? products.length : products.filter((p) => p.category === c).length}</sup>
            </button>
          ))}
        </div>
      </div>
      {shown.length ? (
        <div className="shop-grid">
          {shown.map((p) => (
            <Link key={p._id} href={`/shop/${p.slug}`}>
              <Photo img={p.images[0]} sizes="(max-width: 700px) 50vw, 25vw" label={p.name} />
              <span className="spread"><span className="name">{p.name}</span><span>{p.price}</span></span>
              <span className="spread muted"><span>{p.category}</span><span>{p.status}</span></span>
            </Link>
          ))}
        </div>
      ) : (
        <p className="empty">Nothing here yet.</p>
      )}
    </div>
  )
}
