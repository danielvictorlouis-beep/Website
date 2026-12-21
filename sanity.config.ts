'use client'

import { defineConfig } from 'sanity'
import { structureTool } from 'sanity/structure'
import { schemaTypes } from './sanity/schemas'
import { projectId, dataset, apiVersion } from './sanity/env'

export default defineConfig({
  name: 'default',
  title: 'Daniel Victor Louis',
  basePath: '/admin',
  projectId: projectId || 'placeholder',
  dataset,
  apiVersion,
  schema: {
    types: schemaTypes,
    // Site settings is a single page, so it can't be duplicated or deleted.
    templates: (prev) => prev.filter((t) => t.schemaType !== 'settings'),
  },
  document: {
    actions: (prev, ctx) =>
      ctx.schemaType === 'settings' ? prev.filter((a) => !['delete', 'duplicate', 'unpublish'].includes(a.action || '')) : prev,
  },
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title('Your site')
          .items([
            S.documentTypeListItem('project').title('Projects'),
            S.documentTypeListItem('polaroid').title('Polaroids'),
            S.documentTypeListItem('product').title('Shop'),
            S.divider(),
            S.listItem().title('Site settings').id('settings').child(S.document().schemaType('settings').documentId('settings')),
          ]),
    }),
  ],
})
