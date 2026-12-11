// Categories that have their own landing route. Anything else lists through /posts?category=.
export const CATEGORY_ROUTES = ['ai', 'ott', 'cancel', 'vpn', 'music', 'software', 'life', 'news'] as const

export const categoryPath = (slug: string): string =>
  (CATEGORY_ROUTES as readonly string[]).includes(slug) ? `/${slug}` : `/posts?category=${encodeURIComponent(slug)}`

export const POSTS_PER_PAGE = 30
