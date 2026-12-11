import type { Metadata } from 'next'

import { CategoryPage } from '@/components/CategoryPage'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'

const title = '음악 구독'
const description = '스포티파이·타이달·디저 등 음악 스트리밍 요금제와 싸게 듣는 방법을 정리했습니다.'

export const metadata: Metadata = pageMeta({ title: '음악 스트리밍 구독료 비교', description, path: '/music' })

export default function Page() {
  return (
    <CategoryPage
      halfCategory="music"
      lede={description}
      photo="/photos/student.webp"
      photoAlt="도서관에서 헤드폰으로 공부하는 한국인 여성"
      slug="music"
      title={title}
    />
  )
}
