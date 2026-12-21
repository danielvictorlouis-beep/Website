# danielvictorlouis.com

Portfolio site for Daniel Victor Louis. Next.js + Sanity.

- `/` home: Ring, Stack, List, Polaroid views; Work table and About panel
- `/work/[slug]` project pages
- `/shop`, `/shop/[slug]` shop and product pages
- `/admin` the dashboard (Sanity Studio)

Content lives in Sanity; schemas are in `sanity/schemas`. Until the Sanity project ID is set,
the site shows sample content from `lib/sample.ts`.

Setup and day-to-day editing: see **SETUP.md**.

Environment variables:

```
NEXT_PUBLIC_SANITY_PROJECT_ID=xxxxxxxx
NEXT_PUBLIC_SANITY_DATASET=production
```

Local development: `npm install`, then `npm run dev`.
