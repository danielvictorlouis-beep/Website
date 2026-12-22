import { FadeLink as Link } from '@/components/PageFade'
import Bars from '@/components/Bars'
import { getSettings } from '@/lib/data'

export const metadata = { title: 'Page not found' }

export default async function NotFound() {
  const settings = await getSettings()
  return (
    <div className="shell">
      <Bars settings={settings} />
      <main className="stage not-found">
        <h1>This page doesn’t exist.</h1>
        <Link href="/" className="buy">Back to Overview</Link>
      </main>
    </div>
  )
}
