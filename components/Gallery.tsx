'use client'

import { useEffect, useRef, useState } from 'react'
import type { Img } from '@/lib/data'
import Photo from './Photo'

// Photos at their own proportions; clicking one opens the original file, full size.
// Swipe or use the arrow keys to move between them.
export default function Gallery({ images, label }: { images: Img[]; label: string }) {
  const [open, setOpen] = useState<number | null>(null)
  const [at, setAt] = useState(0)
  const strip = useRef<HTMLDivElement | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (open === null) return
    // A modal dialog keeps the keyboard inside, closes on Escape and hands focus back to the photo.
    if (!dialog.current?.open) dialog.current?.showModal()
    const el = strip.current
    el?.scrollTo({ left: open * el.clientWidth, behavior: 'instant' })
    const onKey = (e: KeyboardEvent) => {
      const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
      if (dir && el) {
        e.preventDefault()
        el.scrollTo({ left: (Math.round(el.scrollLeft / el.clientWidth) + dir) * el.clientWidth, behavior: 'instant' })
      }
    }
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
          <button key={i} type="button" onClick={() => { setAt(i); setOpen(i) }} aria-label={`View image ${i + 1} full size`}>
            <Photo img={im} sizes="(max-width: 900px) 100vw, 28vw" priority={i < 2} />
          </button>
        ))}
      </div>
      {open !== null && (
        <dialog ref={dialog} className="lightbox" aria-label={`${label}, full size`} onClose={() => setOpen(null)}>
          <div className="lightbox-strip" ref={strip} tabIndex={-1} onClick={() => dialog.current?.close()} onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
            {images.map((im, i) => (
              <div key={i}>
                {Math.abs(i - at) <= 1 && <img src={im.url} alt={im.alt || `${label} ${i + 1}`} width={im.width} height={im.height} />}
              </div>
            ))}
          </div>
          {images.length > 1 && <p className="lightbox-count">{at + 1} / {images.length}</p>}
          <button type="button" className="lightbox-close" onClick={() => dialog.current?.close()} aria-label="Close full-size image">
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.4" /></svg>
          </button>
        </dialog>
      )}
    </>
  )
}
