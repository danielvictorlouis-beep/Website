import type { Img } from '@/lib/data'
import { src, srcSet, ratio } from '@/lib/img'

// Shows a photo at its own proportions. Never cropped or stretched.
export default function Photo({
  img,
  width,
  zoom = 1,
  sizes,
  label,
  className,
  style,
  priority,
}: {
  img?: Img | null
  width?: number // fixed display width in px; height follows the photo
  zoom?: number // how much the photo is enlarged on screen, so it loads sharp enough
  sizes?: string
  label?: string
  className?: string
  style?: React.CSSProperties
  priority?: boolean
}) {
  if (!img?.url) {
    return (
      <span className={`ph ${className || ''}`} style={{ width: width ?? '100%', aspectRatio: '4 / 5', ...style }}>
        {label}
      </span>
    )
  }
  return (
    <img
      src={src(img, width ? Math.round(width * 2 * zoom) : 1600)}
      srcSet={width ? undefined : srcSet(img)}
      sizes={width ? undefined : sizes || '100vw'}
      width={img.width}
      height={img.height}
      alt={img.alt || label || ''}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      className={className}
      style={{
        width: width ?? '100%',
        height: 'auto',
        aspectRatio: `${ratio(img)}`,
        background: img.lqip ? `center / cover no-repeat url(${img.lqip})` : '#dcdcda',
        ...style,
      }}
    />
  )
}
