import { createClient } from 'next-sanity'
import { projectId, dataset, apiVersion, isConfigured } from '@/sanity/env'
import { sample } from './sample'

export type Img = {
  url: string // original file, full resolution
  width: number
  height: number
  lqip?: string
  alt?: string
}

export type Project = {
  _id: string
  slug: string
  title: string
  client: string
  year?: string
  categories: string[]
  role?: string
  context?: string
  description?: string
  cover?: Img | null
  gallery: Img[]
}

export type Product = {
  _id: string
  slug: string
  name: string
  category?: string
  price?: string
  format?: string
  edition?: string
  status?: string
  sizes: string[]
  description?: string
  buyUrl?: string
  images: Img[]
}

export type Polaroid = { _id: string; caption?: string; year?: string; image?: Img | null }

export type Settings = {
  name: string
  roleLine: string
  tagline: string
  email?: string
  instagram?: string
  seoDescription?: string
  information?: string
  disciplines: string[]
  clients: string[]
  publications: string[]
  labels: { ring: string; stack: string; list: string; polaroid: string; shop: string; work: string; about: string }
}

const client = isConfigured ? createClient({ projectId, dataset, apiVersion, useCdn: true }) : null

const IMG = `{ "url": asset->url, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height, "lqip": asset->metadata.lqip, alt }`

const PROJECT = `{ _id, "slug": slug.current, title, client, year, "categories": coalesce(categories, []), role, context, description, "cover": cover${IMG}, "gallery": coalesce(gallery[]${IMG}, []) }`
const PRODUCT = `{ _id, "slug": slug.current, name, category, price, format, edition, status, "sizes": coalesce(sizes, []), description, buyUrl, "images": coalesce(images[]${IMG}, []) }`

// Pages refresh their content from the dashboard at most every 60 seconds.
const opts = { next: { revalidate: 60 } }

async function q<T>(query: string, params: Record<string, string> = {}): Promise<T | null> {
  if (!client) return null
  try {
    return await client.fetch<T>(query, params, opts)
  } catch (e) {
    console.error('Content fetch failed', e)
    return null
  }
}

const defaults: Settings = sample.settings

export async function getSettings(): Promise<Settings> {
  const s = await q<Partial<Settings> | null>(`*[_id == "settings"][0]`)
  if (!client) return defaults
  const labels = { ...defaults.labels, ...Object.fromEntries(Object.entries(s?.labels || {}).filter(([, v]) => v)) }
  return {
    ...defaults,
    ...Object.fromEntries(Object.entries(s || {}).filter(([, v]) => v !== null && v !== undefined && v !== '')),
    disciplines: s?.disciplines?.length ? s.disciplines : defaults.disciplines,
    clients: s?.clients?.length ? s.clients : defaults.clients,
    publications: s?.publications?.length ? s.publications : defaults.publications,
    labels,
  } as Settings
}

export async function getProjects(): Promise<Project[]> {
  const r = await q<Project[]>(`*[_type == "project" && defined(slug.current)] | order(coalesce(order, 9999) asc, year desc) ${PROJECT}`)
  return client ? r || [] : sample.projects
}

export async function getProject(slug: string): Promise<Project | null> {
  if (!client) return sample.projects.find((p) => p.slug === slug) || null
  return q<Project>(`*[_type == "project" && slug.current == $slug][0] ${PROJECT}`, { slug })
}

export async function getProducts(): Promise<Product[]> {
  const r = await q<Product[]>(`*[_type == "product" && defined(slug.current)] | order(coalesce(order, 9999) asc, _createdAt desc) ${PRODUCT}`)
  return client ? r || [] : sample.products
}

export async function getProduct(slug: string): Promise<Product | null> {
  if (!client) return sample.products.find((p) => p.slug === slug) || null
  return q<Product>(`*[_type == "product" && slug.current == $slug][0] ${PRODUCT}`, { slug })
}

export async function getPolaroids(): Promise<Polaroid[]> {
  const r = await q<Polaroid[]>(`*[_type == "polaroid"] | order(coalesce(order, 9999) asc, _createdAt asc) { _id, caption, year, "image": image${IMG} }`)
  return client ? r || [] : sample.polaroids
}
