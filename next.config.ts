import type { NextConfig } from 'next'

// Pretty addresses without bracketed folder names (so the files upload cleanly anywhere):
// /work/<name> and /shop/<name> are served by app/work-item and app/product,
// and every /admin/... address is handled by the dashboard page.
const nextConfig: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [
      { source: '/work/:slug', destination: '/work-item?slug=:slug' },
      { source: '/shop/:slug', destination: '/product?slug=:slug' },
      { source: '/admin/:path+', destination: '/admin' },
    ]
  },
}

export default nextConfig
