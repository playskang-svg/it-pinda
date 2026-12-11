import type { Metadata } from 'next'

import { CategoryPage } from '@/components/CategoryPage'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'

const title = 'AI·구독 뉴스'
const description = 'AI 서비스 요금 변경, 새 요금제, OTT 가격 인상 소식을 공식 발표 기준으로 정리합니다.'

export const metadata: Metadata = pageMeta({ title: 'AI·구독 요금 뉴스', description, path: '/news' })

export default function Page() {
  return (
    <CategoryPage
      lede={description}
      photo="/photos/ai.webp"
      photoAlt="카페에서 노트북으로 작업하는 한국인 여성"
      slug="news"
      title={title}
    />
  )
}
