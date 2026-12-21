'use client'

import { useEffect, useState } from 'react'
import type { Img } from '@/lib/data'
import Photo from './Photo'

// Photos at their own proportions; clicking one opens the original file, full size.
export default function Gallery({ images, label }: { images: Img[]; label: string }) {
  const [open, setOpen] = useState<Img | null>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null)
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open])

  if (!images.length) {
    return (
      <div className="gallery">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} style={{ marginBottom: 10 }}><Photo img={null} label={`${label} ${String(i).padStart(2, '0')}`} style={{ borderRadius: 14 }} /></div>
        ))}
      </div>
    )
  }

  return (
    <>
      <div className="gallery">
        {images.map((im, i) => (
          <button key={i} type="button" onClick={() => setOpen(im)} aria-label={`View image ${i + 1} full size`}>
            <Photo img={im} sizes="(max-width: 900px) 100vw, 28vw" priority={i < 2} />
          </button>
        ))}
      </div>
      {open && (
        <button type="button" className="lightbox" onClick={() => setOpen(null)} aria-label="Close full-size image">
          <img src={open.url} alt={open.alt || ''} width={open.width} height={open.height} />
        </button>
      )}
    </>
  )
}
