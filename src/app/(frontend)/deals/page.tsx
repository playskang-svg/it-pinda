import type { Metadata } from 'next'
import Link from 'next/link'

import { DealList } from '@/components/DealList'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import { PhotoHead } from '@/components/PhotoHead'
import { ShareBar } from '@/components/ShareBar'
import { getClient, SITE_URL } from '@/lib/payload'
import { isActiveDeal } from '@/lib/pricing'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'

const title = '이달의 구독 할인'
const description = 'AI·OTT·VPN 공식 프로모션과 묶음 요금, 연간 결제 혜택을 종료일과 함께 모았습니다.'

export const metadata: Metadata = pageMeta({ title, description, path: '/deals' })

export default async function DealsPage() {
  const payload = await getClient()
  const { docs } = await payload.find({ collection: 'deals', limit: 100, depth: 1, pagination: false })
  const deals = docs.filter((deal) => isActiveDeal(deal, new Date()))
  return (
    <>
      <PhotoHead
        eyebrow={<Breadcrumbs items={[{ name: '이달의 할인', path: '/deals' }]} />}
        lede="공식 페이지에 표기된 혜택만 올립니다. 종료일이 지난 할인은 자동으로 사라집니다."
        photo="/photos/receipt.webp"
        title={title}
      />
      <section className="section section--tone">
        <div className="frame">
          <DealList deals={deals} from="deals" />
          <ShareBar card title={title} url={`${SITE_URL}/deals`} />
        </div>
      </section>
      <section className="section">
        <div className="frame">
          <h2>할인 상세 안내</h2>
          <Link className="link-card" href="/posts/ojust-blueprint-auto-design">
            <span>
              <strong>건축도면 자동설계 오주소프트: 42개 공정 공사비 견적과 핀다구독 20% 할인(PINDA24)</strong>
              평수만 넣으면 2026년 표준품셈 기준 42개 공정 공사비를 계산합니다. 첫 화면 샘플과 무료 체험 1회는
              무료, 핀다구독 전용 링크·할인코드 PINDA24로 첫 결제 20% 할인(2027년 3월 31일까지).
            </span>
          </Link>
        </div>
      </section>
    </>
  )
}
