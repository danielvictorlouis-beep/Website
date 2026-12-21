'use client'

import { useEffect, useRef, useState } from 'react'
import type { Img } from '@/lib/data'
import Photo from './Photo'

// Photos at their own proportions; clicking one opens the original file, full size.
export default function Gallery({ images, label }: { images: Img[]; label: string }) {
  const [open, setOpen] = useState<Img | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (!open) return
    // A modal dialog keeps the keyboard inside, closes on Escape and hands focus back to the photo.
    if (!dialog.current?.open) dialog.current?.showModal()
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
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
        <dialog ref={dialog} className="lightbox" aria-label={open.alt || `${label}, full size`} onClose={() => setOpen(null)}>
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Close full-size image">
            <img src={open.url} alt="" width={open.width} height={open.height} />
          </button>
        </dialog>
      )}
    </>
  )
}
