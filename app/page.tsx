import Home from '@/components/Home'
import { getPolaroids, getProjects, getSettings } from '@/lib/data'

export const revalidate = 60

export default async function Page({ searchParams }: { searchParams: Promise<{ panel?: string }> }) {
  const [{ panel }, settings, projects, polaroids] = await Promise.all([searchParams, getSettings(), getProjects(), getPolaroids()])
  return (
    <Home
      settings={settings}
      projects={projects}
      polaroids={polaroids}
      initialPanel={panel === 'work' || panel === 'about' ? panel : undefined}
    />
  )
}
