import type { Img } from './data'

// Sanity's image CDN resizes for screens without changing the shape:
// fit=max keeps the original proportions and never upscales, q=92 keeps detail.
export function src(img: Img, w: number) {
  const width = Math.min(w, img.width || w)
  return `${img.url}?w=${width}&fit=max&auto=format&q=92`
}

export function srcSet(img: Img, widths = [480, 800, 1200, 1600, 2400, 3200]) {
  return widths
    .filter((w, i) => i === 0 || w <= (img.width || w))
    .map((w) => `${src(img, w)} ${Math.min(w, img.width || w)}w`)
    .join(', ')
}

export const ratio = (img?: Img | null, fallback = 4 / 5) => (img && img.width && img.height ? img.width / img.height : fallback)
