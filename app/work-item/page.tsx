import { FadeLink as Link } from '@/components/PageFade'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import Bars from '@/components/Bars'
import Gallery from '@/components/Gallery'
import { getProject, getProjects, getSettings, type Img } from '@/lib/data'

export const revalidate = 60

const CAT: Record<string, string> = { photography: 'Photography', production: 'Production', editorial: 'Editorial', campaign: 'Campaign', music: 'Music', film: 'Film' }

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ slug?: string }> }): Promise<Metadata> {
  const p = await getProject((await searchParams).slug || '')
  if (!p) return {}
  return {
    title: `${p.client}, ${p.title}`,
    description: p.description,
    openGraph: p.cover ? { images: [{ url: `${p.cover.url}?w=1200&fit=max&auto=format` }] } : undefined,
  }
}

const Back = () => (
  <svg width="8" height="10" viewBox="0 0 8 10" aria-hidden="true"><path d="M7 0v10L0 5z" fill="currentColor" opacity=".55" /></svg>
)

export default async function ProjectPage({ searchParams }: { searchParams: Promise<{ slug?: string }> }) {
  const slug = (await searchParams).slug || ''
  const [settings, project, all] = await Promise.all([getSettings(), getProject(slug), getProjects()])
  if (!project) notFound()
  const i = all.findIndex((p) => p.slug === slug)
  const next = all.length > 1 ? all[(i + 1) % all.length] : null
  const images = [project.cover, ...project.gallery].filter(Boolean) as Img[]
  const rows: [string, string | undefined][] = [
    ['Client', project.client],
    ['Categories', project.categories.map((c) => CAT[c] || c).join(', ')],
    ['Year', project.year],
    ['Role', project.role],
    ['Context', project.context],
  ]

  return (
    <div className="page">
      <Bars settings={settings} />
      <main className="detail">
        <div className="detail-left">
          <div className="row">
            <h1 className="pill"><span>{project.title}</span>{project.client !== project.title && <span className="phone-only muted">{project.client}</span>}</h1>
            <Link href="/" className="pill"><span>Back to Overview</span><Back /></Link>
          </div>
          <section className="card" aria-label="Project details">
            <h2 className="label" style={{ paddingBottom: 8, borderBottom: '1px solid var(--line)' }}>Information</h2>
            <dl>
              {rows.filter(([, v]) => v).map(([k, v]) => (
                <div key={k} style={{ display: 'contents' }}><dt>{k}:</dt><dd>{v}</dd></div>
              ))}
            </dl>
            {project.description && (
              <>
                <h2 className="label" style={{ marginTop: 10, paddingBottom: 8, borderBottom: '1px solid var(--line)' }}>Description</h2>
                <p>{project.description}</p>
              </>
            )}
          </section>
        </div>
        <div className="detail-right">
          <Gallery images={images} label={project.client} />
        </div>
      </main>
      {next && (
        <footer className="next">
          <Link href={`/work/${next.slug}`}>Next: {next.title}</Link>
        </footer>
      )}
    </div>
  )
}
