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
  p('on-tour', 'On tour', 'On tour', ['production', 'music'], '', 'Producer, photographer', 'Full tour coverage', 'Tour coverage: stills, recaps and social content for the artist.'),
  p('billboard', 'Billboard', 'Billboard Canada × Arabia', ['editorial', 'production'], '', 'Digital producer', 'Billboard Canada × Billboard Arabia', ''),
  p('red-bull', 'Red Bull', 'Red Bull', ['campaign', 'production'], '', '', '', ''),
  p('mille-world-thelonious-stokes', 'Mille World', 'Thelonious Stokes', ['editorial'], '', 'Writer', 'Interview, Mille World Magazine', 'An interview with performance artist Thelonious Stokes, in the magazine’s Q&A format, with quote cards for Instagram.'),
  p('kimchi-molokhia', 'Kimchi Molokhia', 'Feature film', ['film'], '', 'Director', 'First feature, with Butter Films', 'Co-written with Seif Omar, with FalafelKimchi in the lead.'),
]

const pr = (slug: string, name: string, category: string, format: string, description = '', sizes: string[] = []): Product => ({
  _id: slug, slug, name, category, format, description, sizes, status: 'Coming soon', images: [],
})

const products: Product[] = [
  pr('graphic-tee-01', 'Graphic tee 01', 'T-shirts', 'Sizes S, M, L, XL', 'Heavyweight cotton tee with a print from the archive.', ['S', 'M', 'L', 'XL']),
  pr('graphic-tee-02', 'Graphic tee 02', 'T-shirts', 'Sizes S, M, L, XL', '', ['S', 'M', 'L', 'XL']),
  pr('poster-01', 'Poster 01', 'Posters', '', 'Printed from the original film scan.'),
  pr('poster-02', 'Poster 02', 'Posters', ''),
  pr('postcard-set', 'Postcard set', 'Postcards', '', 'A set of postcards from the film archive.'),
  pr('polaroid-frame', 'Polaroid frame', 'Frames', 'Fits one instant print', 'A frame made for a single Polaroid.'),
  pr('photo-book', 'Photo book', 'Books', ''),
  pr('magazine', 'Magazine', 'Books', ''),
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
