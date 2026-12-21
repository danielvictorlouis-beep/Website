// Filled in from the environment. On Vercel these are set in Project Settings → Environment Variables.
export const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'uopnzut5'
export const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production'
export const apiVersion = '2025-01-01'

// True once the dashboard has been connected. Until then the site shows sample content.
export const isConfigured = /^[a-z0-9-]+$/.test(projectId)
