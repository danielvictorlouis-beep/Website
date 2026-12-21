// Placeholder content shown only until the dashboard is connected.
import type { Project, Product, Polaroid, Settings } from './data'

const p = (slug: string, client: string, title: string, categories: string[], year: string, role: string, context: string, description: string): Project => ({
  _id: slug, slug, client, title, categories, year, role, context, description, cover: null, gallery: [],
})

const projects: Project[] = [
  p('elyanna-north-coast', 'Elyanna', 'North Coast', ['photography', 'music'], '2026', 'Photography', 'Concert and backstage coverage', 'From hotel getting-ready to a 7:45 PM beach performance, with the camera and film-stock kit planned around the light changing at sunset.'),
  p('okhtein-aya-x-cybex', 'Okhtein', 'Aya × Cybex', ['campaign', 'photography'], '2026', 'Photography', 'Brand campaign, with Echo Agency', ''),
  p('sole-dxb', 'Sole DXB', 'Festival coverage', ['photography', 'production'], '', 'Photography, production lead', 'Festival coverage in Dubai', 'Shot alongside Omar Abul-Ata while running the production team and its video deliverables.'),
  p('paris-fashion-week', 'Paris Fashion Week', 'Paris Fashion Week', ['photography', 'editorial'], '', 'Photography', '', ''),
  p('billboard', 'Billboard', 'Billboard Canada × Arabia', ['editorial', 'production'], '', 'Digital producer', 'Billboard Canada × Billboard Arabia', ''),
  p('mille-world-thelonious-stokes', 'Mille World', 'Thelonious Stokes', ['editorial'], '', 'Writer', 'Interview, Mille World Magazine', 'An interview with performance artist Thelonious Stokes, in the magazine’s Q&A format.'),
  p('kimchi-molokhia', 'Kimchi Molokhia', 'Feature film', ['film'], '', 'Director', 'First feature, with Butter Films', 'Co-written with Seif Omar, with FalafelKimchi in the lead.'),
]

const pr = (slug: string, name: string, category: string, format: string, sizes: string[] = []): Product => ({
  _id: slug, slug, name, category, format, sizes, status: 'Coming soon', images: [],
})

const products: Product[] = [
  pr('graphic-tee-01', 'Graphic tee 01', 'T-shirts', 'Heavyweight cotton', ['S', 'M', 'L', 'XL']),
  pr('poster-01', 'Poster 01', 'Posters', 'A2'),
  pr('postcard-set', 'Postcard set', 'Postcards', 'Set of cards'),
  pr('polaroid-frame', 'Polaroid frame', 'Frames', 'Fits one instant print'),
  pr('photo-book', 'Photo book', 'Books', ''),
]

const polaroids: Polaroid[] = Array.from({ length: 20 }, (_, i) => ({ _id: 'pol' + i, caption: '', image: null }))

const settings: Settings = {
  name: 'Daniel Victor Louis',
  roleLine: 'Photography + Creative Production',
  tagline: 'photographs, mostly on film.',
  email: 'daniel.victor.louis@gmail.com',
  instagram: '',
  seoDescription: 'Daniel Victor Louis — photographer, creative producer and writer based in Cairo.',
  information: 'photographer, producer and writer based in cairo.\nshooting mostly on film, in available light.\ntour coverage, campaigns and editorial across the region and beyond.',
  disciplines: ['Photography', 'Creative Production', 'Film Direction', 'Editorial Writing'],
  clients: ['Red Bull', 'Okhtein', 'Hype', 'Dina Shaker', 'Be Indie'],
  publications: ['Billboard', 'Complex MENA', 'The Fader', 'GQ Middle East', 'Mille World'],
  labels: { ring: 'Ring', stack: 'Stack', list: 'List', polaroid: 'Polaroid', shop: 'Shop', work: 'Work', about: 'About' },
}

export const sample = { projects, products, polaroids, settings }
