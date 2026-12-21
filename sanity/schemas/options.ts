// Shared option lists. Add a word here and it appears as a choice in the dashboard.
export const projectCategories = [
  { title: 'Photography', value: 'photography' },
  { title: 'Production', value: 'production' },
  { title: 'Editorial', value: 'editorial' },
  { title: 'Campaign', value: 'campaign' },
  { title: 'Music', value: 'music' },
  { title: 'Film', value: 'film' },
]

export const productCategories = [
  { title: 'T-shirts', value: 'T-shirts' },
  { title: 'Posters', value: 'Posters' },
  { title: 'Postcards', value: 'Postcards' },
  { title: 'Frames', value: 'Frames' },
  { title: 'Books', value: 'Books' },
]

// Images keep their original file and full resolution. No hotspot cropping is offered,
// so nothing on the site is ever cropped or reshaped from the upload.
export const imageField = (name: string, title: string, description?: string) => ({
  name,
  title,
  type: 'image',
  description,
  options: { hotspot: false, metadata: ['dimensions', 'lqip'] },
  fields: [{ name: 'alt', title: 'Description (for screen readers)', type: 'string' }],
})
