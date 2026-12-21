import { defineField, defineType } from 'sanity'

export default defineType({
  name: 'settings',
  title: 'Site settings',
  type: 'document',
  groups: [
    { name: 'general', title: 'General', default: true },
    { name: 'about', title: 'About panel' },
    { name: 'labels', title: 'Button labels' },
  ],
  fields: [
    defineField({ name: 'name', title: 'Name in the top bar', type: 'string', group: 'general', initialValue: 'Daniel Victor Louis' }),
    defineField({ name: 'roleLine', title: 'Line beside your name', type: 'string', group: 'general', initialValue: 'Photography + Creative Production' }),
    defineField({ name: 'tagline', title: 'Ring tagline', type: 'string', group: 'general', description: 'Shown in the middle of the Ring', initialValue: 'photographs, mostly on film.' }),
    defineField({ name: 'email', title: 'Email', type: 'string', group: 'general', initialValue: 'daniel.victor.louis@gmail.com' }),
    defineField({ name: 'instagram', title: 'Instagram link', type: 'url', group: 'general' }),
    defineField({ name: 'seoDescription', title: 'Description for Google and link previews', type: 'text', rows: 2, group: 'general' }),

    defineField({ name: 'information', title: 'Information', type: 'text', rows: 5, group: 'about' }),
    defineField({ name: 'disciplines', title: 'Disciplines', type: 'array', of: [{ type: 'string' }], group: 'about' }),
    defineField({ name: 'clients', title: 'Selected clients', type: 'array', of: [{ type: 'string' }], group: 'about' }),
    defineField({ name: 'publications', title: 'Publications', type: 'array', of: [{ type: 'string' }], group: 'about' }),

    defineField({
      name: 'labels',
      title: 'Button labels',
      type: 'object',
      group: 'labels',
      description: 'Rename any button on the site.',
      fields: [
        { name: 'ring', title: 'Ring', type: 'string', initialValue: 'Ring' },
        { name: 'stack', title: 'Stack', type: 'string', initialValue: 'Stack' },
        { name: 'list', title: 'List', type: 'string', initialValue: 'List' },
        { name: 'polaroid', title: 'Polaroid', type: 'string', initialValue: 'Polaroid' },
        { name: 'shop', title: 'Shop', type: 'string', initialValue: 'Shop' },
        { name: 'work', title: 'Work', type: 'string', initialValue: 'Work' },
        { name: 'about', title: 'About', type: 'string', initialValue: 'About' },
      ],
    }),
  ],
  preview: { prepare: () => ({ title: 'Site settings' }) },
})
