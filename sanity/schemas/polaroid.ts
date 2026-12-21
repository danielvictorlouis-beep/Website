import { defineField, defineType } from 'sanity'
import { imageField } from './options'

export default defineType({
  name: 'polaroid',
  title: 'Polaroids',
  type: 'document',
  fields: [
    defineField({ ...imageField('image', 'Scan', 'Upload the whole scan, frame included. It is shown exactly as scanned.'), validation: (r: any) => r.required() } as any),
    defineField({ name: 'caption', title: 'Caption', type: 'string', description: 'Shown under the Polaroid when it is pulled out, e.g. carisa' }),
    defineField({ name: 'year', title: 'Year', type: 'string' }),
    defineField({ name: 'order', title: 'Order', type: 'number', description: 'Lower numbers come first.' }),
  ],
  preview: { select: { title: 'caption', media: 'image' } },
})
