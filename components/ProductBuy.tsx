'use client'

import { useState } from 'react'

export default function ProductBuy({ sizes, status, buyUrl }: { sizes: string[]; status?: string; buyUrl?: string }) {
  const [size, setSize] = useState(sizes[Math.min(1, sizes.length - 1)] || '')
  const live = status === 'Available' && !!buyUrl
  return (
    <>
      {sizes.length > 0 && (
        <div className="sizes" role="group" aria-label="Size">
          {sizes.map((s) => (
            <button key={s} type="button" aria-pressed={size === s} onClick={() => setSize(s)}>{s}</button>
          ))}
        </div>
      )}
      {live ? (
        <a className="buy" href={buyUrl} target="_blank" rel="noreferrer">Buy{size ? ` · ${size}` : ''}</a>
      ) : (
        <span className="buy" aria-disabled="true">{status === 'Sold out' ? 'Sold out' : 'Add to bag · Coming soon'}</span>
      )}
    </>
  )
}
