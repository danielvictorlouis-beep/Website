import { defineField, defineType } from 'sanity'
import { imageField, productCategories } from './options'

export default defineType({
  name: 'product',
  title: 'Shop',
  type: 'document',
  fields: [
    defineField({ name: 'name', title: 'Name', type: 'string', validation: (r) => r.required() }),
    defineField({
      name: 'slug',
      title: 'Web address',
      type: 'slug',
      description: 'Click Generate. The page will live at danielvictorlouis.com/shop/…',
      options: { source: 'name', maxLength: 80 },
      validation: (r) => r.required(),
    }),
    defineField({ name: 'category', title: 'Category', type: 'string', options: { list: productCategories } }),
    defineField({ name: 'price', title: 'Price', type: 'string', description: 'Written as you want it shown, e.g. EGP 1,200 or $45' }),
    defineField({ name: 'format', title: 'Format', type: 'string', description: 'e.g. A2 poster, or Heavyweight cotton' }),
    defineField({ name: 'edition', title: 'Edition', type: 'string', description: 'e.g. Edition of 50' }),
    defineField({
      name: 'status',
      title: 'Status',
      type: 'string',
      options: { list: ['Available', 'Coming soon', 'Sold out'], layout: 'radio' },
      initialValue: 'Coming soon',
    }),
    defineField({
      name: 'sizes',
      title: 'Sizes',
      type: 'array',
      of: [{ type: 'string' }],
      description: 'For clothing. Leave empty for prints and books.',
      options: { layout: 'tags' },
    }),
    defineField({ name: 'description', title: 'Description', type: 'text', rows: 4 }),
    defineField({
      name: 'buyUrl',
      title: 'Buy link',
      type: 'url',
      description: 'Optional. Paste a Stripe or Shopify payment link and the Buy button goes live.',
    }),
    defineField({
      name: 'images',
      title: 'Images',
      type: 'array',
      of: [imageField('image', 'Image')],
      options: { layout: 'grid' },
      description: 'The first image is the one shown in the shop grid.',
    }),
    defineField({ name: 'order', title: 'Order', type: 'number', description: 'Lower numbers come first.' }),
  ],
  preview: {
    select: { title: 'name', subtitle: 'price', media: 'images.0' },
  },
})
