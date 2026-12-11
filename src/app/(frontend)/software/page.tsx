import type { Metadata } from 'next'

import { CategoryPage } from '@/components/CategoryPage'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'

const title = '소프트웨어 구독'
const description = '오피스·디자인·PDF·보안 소프트웨어 구독 요금과 할인 받는 방법을 정리했습니다.'

export const metadata: Metadata = pageMeta({ title: '소프트웨어 구독료 비교', description, path: '/software' })

export default function Page() {
  return (
    <CategoryPage
      halfCategory="software"
      lede={description}
      photo="/photos/compare.webp"
      photoAlt="집 책상에서 노트북으로 요금을 비교하는 한국인 남성"
      slug="software"
      title={title}
    />
  )
}
