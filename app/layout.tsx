import type { Metadata } from 'next'
import '@fontsource-variable/archivo/wdth.css'
import '@fontsource-variable/inter-tight/wght.css'
import Cursor from '@/components/Cursor'
import PageFade from '@/components/PageFade'
import { getSettings } from '@/lib/data'
import './globals.css'


export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings()
  return {
    metadataBase: new URL('https://danielvictorlouis.com'),
    title: { default: s.name, template: `%s — ${s.name}` },
    description: s.seoDescription,
    openGraph: { title: s.name, description: s.seoDescription, url: '/', siteName: s.name, type: 'website' },
  }
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}<PageFade /><Cursor /></body>
    </html>
  )
}
