import type { Metadata } from 'next'

import { CategoryPage } from '@/components/CategoryPage'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'

const title = '학습·생활 구독'
const description = '듀오링고·코세라·뉴스·운동 앱 등 학습·생활 구독 요금과 아끼는 방법을 정리했습니다.'

export const metadata: Metadata = pageMeta({ title: '학습·생활 구독료 비교', description, path: '/life' })

export default function Page() {
  return (
    <CategoryPage
      halfCategory="life"
      lede={description}
      photo="/photos/family.webp"
      photoAlt="거실에서 태블릿을 함께 보는 한국인 가족"
      slug="life"
      title={title}
    />
  )
}
