import type { Metadata } from 'next'
import Link from 'next/link'

import { Breadcrumbs } from '@/components/Breadcrumbs'
import { PhotoHead } from '@/components/PhotoHead'
import { PostList } from '@/components/PostList'
import { POSTS_PER_PAGE } from '@/lib/categories'
import { getClient, publishedWhere } from '@/lib/payload'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'

type Props = { searchParams: Promise<{ page?: string; category?: string }> }

const readPage = (value?: string) => Math.max(1, Number.parseInt(value ?? '1', 10) || 1)

const listPath = (page: number, category?: string) => {
  const query = new URLSearchParams()
  if (category) query.set('category', category)
  if (page > 1) query.set('page', String(page))
  const text = query.toString()
  return text ? `/posts?${text}` : '/posts'
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { page, category } = await searchParams
  const current = readPage(page)
  return pageMeta({
    title: current > 1 ? `전체 글 ${current}쪽` : '전체 글',
    description: 'AI·OTT·음악·소프트웨어 구독료와 할인, 해지·환불 정보를 다룬 글 모음입니다.',
    path: listPath(current, category),
  })
}

export default async function PostsPage({ searchParams }: Props) {
  const { page, category } = await searchParams
  const current = readPage(page)
  const payload = await getClient()
  const categoryDoc = category
    ? (await payload.find({ collection: 'categories', where: { slug: { equals: category } }, limit: 1, depth: 0 })).docs[0]
    : undefined
  const where = categoryDoc
    ? { and: [...publishedWhere().and, { category: { equals: categoryDoc.id } }] }
    : publishedWhere()
  const result = await payload.find({
    collection: 'posts',
    where,
    limit: POSTS_PER_PAGE,
    page: current,
    depth: 1,
    sort: '-publishedAt',
  })
  const heading = categoryDoc ? `${categoryDoc.title} 글` : '전체 글'
  return (
    <>
      <PhotoHead
        eyebrow={<Breadcrumbs items={[{ name: heading, path: listPath(current, category) }]} />}
        lede={`구독료와 할인, 해지·환불 정보를 다룬 글 ${result.totalDocs}개를 모았습니다.`}
        photo="/photos/student.webp"
        title={current > 1 ? `${heading} (${current}쪽)` : heading}
      />
      <section className="section">
        <div className="frame">
          <PostList feature={current === 1} posts={result.docs} />
          {result.totalPages > 1 ? (
            <nav aria-label="쪽 이동" className="pager">
              {result.hasPrevPage ? <Link href={listPath(current - 1, category)}>← 이전</Link> : null}
              <span>
                {current} / {result.totalPages}
              </span>
              {result.hasNextPage ? <Link href={listPath(current + 1, category)}>다음 →</Link> : null}
            </nav>
          ) : null}
        </div>
      </section>
    </>
  )
}
