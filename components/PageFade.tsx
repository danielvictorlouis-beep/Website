'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useLayoutEffect, useRef } from 'react'

const OUT = 260
const IN = 480
const useIsoLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect

let fading: Animation | null = null
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Opens in a new tab, downloads and the like are left to the browser.
export const plainClick = (e: React.MouseEvent) =>
  !e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey

// Sits in the layout: each new page fades in under the top bar. The first page of a visit just appears.
export default function PageFade() {
  const path = usePathname()
  const before = useRef(path)
  useIsoLayout(() => {
    if (before.current === path) return
    before.current = path
    fading?.cancel()
    fading = null
    if (!calm()) document.querySelector('main')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: IN, easing: 'cubic-bezier(.3,0,.2,1)' })
  }, [path])
  return null
}

// A link that fades the current page out before moving on.
export function FadeLink({ href, onClick, ...rest }: Omit<React.ComponentProps<typeof Link>, 'href'> & { href: string }) {
  const router = useRouter()
  return (
    <Link
      {...rest}
      href={href}
      onClick={(e) => {
        onClick?.(e)
        const main = document.querySelector('main')
        if (!main || !plainClick(e) || calm() || new URL(href, window.location.href).pathname === window.location.pathname) return
        e.preventDefault()
        if (fading) return
        const run = main.animate([{ opacity: 1 }, { opacity: 0 }], { duration: OUT, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' })
        fading = run
        setTimeout(() => router.push(href), OUT)
        // If the next page never arrives, show this one again
        setTimeout(() => { if (fading === run) { run.cancel(); fading = null } }, 6000)
      }}
    />
  )
}
