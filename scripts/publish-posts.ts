// Publishes post JSON files (content/posts/*.json) to Payload. Matched by slug, so re-running updates in place.
// Run: NODE_ENV=production pnpm payload run scripts/publish-posts.ts            (all files)
//      POSTS_GLOB=batch-03 NODE_ENV=production pnpm payload run scripts/publish-posts.ts   (files whose name contains it)
// A future publishedAt keeps the post hidden until that time (see Posts.ts), which is how posts are scheduled.
import fs from 'node:fs'
import path from 'node:path'

import { getPayload } from 'payload'

import config from '../src/payload.config'

type Part = string | { text: string; url: string } | { b: string }
type Block =
  | { h2: string }
  | { h3: string }
  | { p: Part[] | string }
  | { ul: (Part[] | string)[] }
  | { ol: (Part[] | string)[] }
  | { table: { head: string[]; rows: string[][] } }
  | { quote: string[] }

type PostFile = {
  slug: string
  title: string
  metaTitle?: string
  summary: string
  category: string
  hero?: string
  products?: string[]
  services?: string[]
  related?: string[]
  sources?: { label: string; url: string }[]
  verifiedAt: string
  publishedAt: string
  body: Block[]
}

const CATEGORY_TITLES: Record<string, string> = {
  ai: 'AI 구독',
  ott: 'OTT 구독',
  cancel: '해지·환불',
  vpn: 'VPN',
  music: '음악 구독',
  software: '소프트웨어 구독',
  life: '학습·생활 구독',
  news: 'AI·구독 뉴스',
}
const DEFAULT_HERO: Record<string, string> = {
  ai: 'ai',
  ott: 'ott',
  cancel: 'cancel',
  vpn: 'vpn',
  music: 'student',
  software: 'compare',
  life: 'family',
  news: 'ai',
}

const payload = await getPayload({ config })
const DIR = path.resolve('content/posts')
const filter = process.env.POSTS_GLOB ?? ''
const files = fs
  .readdirSync(DIR)
  .filter((f) => f.endsWith('.json') && f.includes(filter))
  .sort()

/* eslint-disable @typescript-eslint/no-explicit-any */
const textNode = (text: string, format = 0) => ({ type: 'text', version: 1, text, format, mode: 'normal', style: '', detail: 0 })
const element = (type: string, children: any[], extra: any = {}) => ({
  type,
  version: 1,
  direction: 'ltr',
  format: '',
  indent: 0,
  children,
  ...extra,
})
const inline = (parts: Part[] | string): any[] =>
  (typeof parts === 'string' ? [parts] : (parts as any[]).flat(3)).map((part: Part) => {
    if (typeof part === 'string') return textNode(part)
    if ('b' in part) return textNode(part.b, 1)
    const external = /^https?:/.test(part.url) && !part.url.startsWith('https://it.pinda.kr')
    return element('link', [textNode(part.text)], {
      fields: { linkType: 'custom', url: part.url, newTab: external },
    })
  })
const para = (parts: Part[] | string) => element('paragraph', inline(parts), { textFormat: 0, textStyle: '' })
const list = (items: (Part[] | string)[], tag: 'ul' | 'ol') =>
  element(
    'list',
    items.map((item, index) => element('listitem', inline(item), { value: index + 1 })),
    { listType: tag === 'ul' ? 'bullet' : 'number', tag, start: 1 },
  )
const cell = (text: string, header: boolean) =>
  element('tablecell', [para(text)], { headerState: header ? 1 : 0, colSpan: 1, rowSpan: 1, backgroundColor: null })
const table = (head: string[], rows: string[][]) =>
  element('table', [
    element('tablerow', head.map((h) => cell(h, true))),
    ...rows.map((row) => element('tablerow', row.map((c) => cell(c, false)))),
  ])

const toLexical = (blocks: Block[]) => ({
  root: element(
    'root',
    blocks.map((block): any => {
      if ('h2' in block) return element('heading', [textNode(block.h2)], { tag: 'h2' })
      if ('h3' in block) return element('heading', [textNode(block.h3)], { tag: 'h3' })
      if ('ul' in block) return list(block.ul, 'ul')
      if ('ol' in block) return list(block.ol, 'ol')
      if ('table' in block) return table(block.table.head, block.table.rows)
      if ('quote' in block) return element('quote', block.quote.flatMap((line, i) => (i ? [{ type: 'linebreak', version: 1 }, textNode(line)] : [textNode(line)])))
      return para(block.p)
    }),
  ),
})

const retry = async <T,>(fn: () => Promise<T>, label: string): Promise<T> => {
  for (let i = 0; ; i++) {
    try { return await fn() } catch (e) { if (i >= 4) throw e; console.log('retry', label, i + 1, String(e).slice(0, 80)); await new Promise((r) => setTimeout(r, 3000 * (i + 1))) }
  }
}
const findOne = async (collection: any, where: any) => retry(async () =>
  ((await payload.find({ collection, where, limit: 1, depth: 0, draft: true } as any)).docs[0] ??
    (await payload.find({ collection, where, limit: 1, depth: 0, draft: false, overrideAccess: true } as any)).docs[0]) as any, 'find')

const categoryIds: Record<string, number> = {}
for (const [slug, title] of Object.entries(CATEGORY_TITLES)) {
  const doc = (await findOne('categories', { slug: { equals: slug } })) ?? (await payload.create({ collection: 'categories', data: { slug, title } }))
  categoryIds[slug] = doc.id
}
const mediaIds: Record<string, number> = {}
const mediaId = async (name: string) => {
  if (!mediaIds[name]) mediaIds[name] = (await findOne('media', { filename: { equals: `${name}.webp` } })).id
  return mediaIds[name]
}
const productIds: Record<string, number> = {}
const productId = async (slug: string) => {
  if (!(slug in productIds)) productIds[slug] = (await findOne('gamsgo-products', { slug: { equals: slug } }))?.id
  return productIds[slug]
}
const serviceId = async (slug: string) => (await findOne('services', { slug: { equals: slug } }))?.id

if (process.env.RELATED_ONLY) {
  const all = (await payload.find({ collection: 'posts', limit: 5000, depth: 0, draft: false, overrideAccess: true, pagination: false, select: { slug: true, relatedPosts: true } } as any)).docs as any[]
  const idOf = new Map(all.map((d) => [d.slug, d.id]))
  let n = 0
  for (const file of files) {
    const post: PostFile = JSON.parse(fs.readFileSync(path.join(DIR, file), 'utf8'))
    const doc = all.find((d) => d.slug === post.slug)
    if (!doc || (doc.relatedPosts ?? []).length || !(post.related ?? []).length) continue
    const ids = post.related!.map((s) => idOf.get(s)).filter((x) => x && x !== doc.id)
    if (!ids.length) continue
    try { await retry(() => payload.update({ collection: 'posts', id: doc.id, data: { relatedPosts: ids, _status: 'published' }, depth: 0 } as any), 'rel ' + post.slug); n++; console.log('rel', n, post.slug) } catch (e) { console.log('FAILED rel', post.slug) }
  }
  console.log('posts related', n, 'total', all.length)
  process.exit(0)
}
const saved: Record<string, { id: number; related: string[] }> = {}
let done = 0
for (const file of files) {
  const post: PostFile = JSON.parse(fs.readFileSync(path.join(DIR, file), 'utf8'))
  if (process.env.SKIP_EXISTING) {
    const found = await findOne('posts', { slug: { equals: post.slug } })
    if (found) { saved[post.slug] = { id: found.id, related: post.related ?? [] }; done += 1; continue }
  }
  const data = {
    title: post.title,
    slug: post.slug,
    metaTitle: post.metaTitle,
    summary: post.summary,
    category: categoryIds[post.category],
    heroImage: await mediaId(post.hero ?? DEFAULT_HERO[post.category] ?? 'hero'),
    content: toLexical(post.body),
    relatedServices: (await Promise.all((post.services ?? []).map(serviceId))).filter(Boolean),
    gamsgoProducts: (await Promise.all((post.products ?? []).map(productId))).filter(Boolean),
    sources: post.sources ?? [],
    verifiedAt: new Date(post.verifiedAt).toISOString(),
    publishedAt: new Date(post.publishedAt).toISOString(),
    _status: 'published',
  }
  let doc: any
  try { doc = await retry(async () => {
    const existing = await findOne('posts', { slug: { equals: post.slug } })
    return existing
      ? payload.update({ collection: 'posts', id: existing.id, data, depth: 0 } as any)
      : payload.create({ collection: 'posts', data, depth: 0 } as any)
  }, post.slug) } catch (e) { console.log('FAILED', post.slug, String(e).slice(0, 120)); continue }
  saved[post.slug] = { id: doc.id, related: post.related ?? [] }
  done += 1
  console.log('saved', done, '/', files.length, post.slug)
}

// Second pass: related posts can point at posts saved later in the same run, or already on the site.
for (const [slug, { id, related }] of Object.entries(saved)) {
  if (!related.length) continue
  const ids: number[] = []
  for (const other of related) {
    const target = saved[other]?.id ?? (await findOne('posts', { slug: { equals: other } }))?.id
    if (target && target !== id) ids.push(target)
  }
  if (ids.length) await retry(() => payload.update({ collection: 'posts', id, data: { relatedPosts: ids, _status: 'published' }, depth: 0 } as any), 'rel ' + slug)
  void slug
}
console.log('posts', done)
process.exit(0)
