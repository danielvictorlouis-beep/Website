import { defineField, defineType } from 'sanity'
import { imageField, projectCategories } from './options'

export default defineType({
  name: 'project',
  title: 'Projects',
  type: 'document',
  fields: [
    defineField({ name: 'title', title: 'Title', type: 'string', description: 'e.g. North Coast', validation: (r) => r.required() }),
    defineField({ name: 'client', title: 'Client', type: 'string', description: 'Shown big in the List view, e.g. Elyanna', validation: (r) => r.required() }),
    defineField({
      name: 'slug',
      title: 'Web address',
      type: 'slug',
      description: 'Click Generate. The page will live at danielvictorlouis.com/work/…',
      options: { source: (doc: any) => `${doc.client || ''} ${doc.title || ''}`, maxLength: 80 },
      validation: (r) => r.required(),
    }),
    defineField({ name: 'year', title: 'Year', type: 'string', description: 'e.g. 2026 or 2021–2024' }),
    defineField({
      name: 'categories',
      title: 'Categories',
      type: 'array',
      of: [{ type: 'string' }],
      options: { list: projectCategories, layout: 'grid' },
    }),
    defineField({ name: 'role', title: 'Role', type: 'string', description: 'e.g. Photography, production lead' }),
    defineField({ name: 'context', title: 'Context', type: 'string', description: 'e.g. Festival coverage in Dubai' }),
    defineField({ name: 'description', title: 'Description', type: 'text', rows: 4 }),
    defineField({ ...imageField('cover', 'Cover image', 'Used in the Ring, Stack, List and Work table'), validation: (r: any) => r.required() } as any),
    defineField({
      name: 'gallery',
      title: 'Gallery',
      type: 'array',
      description: 'Drag in as many photos as you like, in full resolution. Drag to reorder.',
      of: [imageField('image', 'Image')],
      options: { layout: 'grid' },
    }),
    defineField({ name: 'order', title: 'Order', type: 'number', description: 'Lower numbers come first. Leave empty to sort by year.' }),
  ],
  orderings: [{ title: 'Order', name: 'orderAsc', by: [{ field: 'order', direction: 'asc' }] }],
  preview: {
    select: { title: 'client', subtitle: 'title', media: 'cover' },
  },
})
