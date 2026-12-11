import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cache } from 'react'

import { Breadcrumbs } from '@/components/Breadcrumbs'
import { CopyCode } from '@/components/CopyCode'
import { GamsgoIntro } from '@/components/GamsgoIntro'
import { HalfButton } from '@/components/HalfButton'
import { HalfGrid } from '@/components/HalfGrid'
import { JsonLd } from '@/components/JsonLd'
import { PhotoHead } from '@/components/PhotoHead'
import { PlanTable } from '@/components/PlanTable'
import { ShareBar } from '@/components/ShareBar'
import { getPlanRows } from '@/lib/data'
import { CATEGORY_LABEL, GAMSGO_CODE, getHalfProduct, getHalfProducts, halfHref } from '@/lib/half'
import { PostList } from '@/components/PostList'
import { getClient, publishedWhere, SITE_URL } from '@/lib/payload'
import { formatDate, formatPrice } from '@/lib/pricing'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ slug: string }> }

const PHOTO: Record<string, string> = {
  ai: '/photos/ai.webp',
  ott: '/photos/ott.webp',
  music: '/photos/student.webp',
  software: '/photos/compare.webp',
  life: '/photos/family.webp',
}

const getProduct = cache(getHalfProduct)

// 검색 의도가 '공식 가격'인 상품은 제목·설명·첫 단락을 공식 요금 기준으로 쓴다. 값은 공식 안내를 직접 확인한 것만.
type OfficialRow = { plan: string; web: string; ios: string; note: string }
const OFFICIAL: Record<
  string,
  { title: string; description: string; h1: string; lede: string; rows: OfficialRow[]; source: string; sourceUrl: string; checked: string }
> = {
  youtube: {
    title: '유튜브 프리미엄 가격 2026 — 월 14,900원, 라이트 8,500원 비교',
    description:
      '유튜브 프리미엄 가격은 웹·Android 결제 기준 월 14,900원, 프리미엄 라이트 8,500원, 뮤직 프리미엄 11,990원입니다(2026년 12월 확인). 아이폰 앱 결제 차이와 한국에 없는 가족·학생 요금제, 공유 구독 가격까지 정리했습니다.',
    h1: '유튜브 프리미엄 가격 (2026년 12월)',
    lede: '한국 유튜브 프리미엄은 웹·Android 결제 기준 월 14,900원입니다. 음악과 Shorts를 빼고 영상 광고만 없애는 프리미엄 라이트는 월 8,500원입니다. 한국에는 가족·학생·연간 요금제가 없습니다.',
    rows: [
      { plan: '유튜브 프리미엄', web: '14,900원', ios: '19,500원(참고)', note: '모든 동영상 광고 없음 · 백그라운드 재생 · 오프라인 저장 · YouTube Music 포함' },
      { plan: '프리미엄 라이트', web: '8,500원', ios: '10,900원(참고)', note: '대부분의 동영상 광고 없음(음악·Shorts 제외), YouTube Music 미포함' },
      { plan: '뮤직 프리미엄', web: '11,990원', ios: '앱에서 확인', note: 'YouTube Music 앱만 광고 없음' },
    ],
    source: '웹·Android 요금은 YouTube 공식 블로그(한국) 프리미엄 라이트 출시 안내 기준. 아이폰 앱 결제가(참고)는 YouTube 공식 발표가 아니라 이용자 글에 인용된 앱스토어 표시 금액이며 직접 확인하지 못했습니다. 앱스토어 결제 화면에서 다시 확인하세요',
    sourceUrl: 'https://blog.youtube/intl/ko-kr/news-and-events/yt-premium-lite-kr/',
    checked: '2026년 12월 10일',
  },
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const product = await getProduct(slug)
  if (!product) return {}
  const price = product.monthlyPrice ? `월 ${formatPrice(product.monthlyPrice, 'KRW')}부터` : '최저가'
  const official = OFFICIAL[product.slug]
  if (official) {
    return pageMeta({ title: official.title, description: official.description, path: `/half/${product.slug}` })
  }
  return pageMeta({
    title: `${product.name} 반값 구독 — 겜스고 ${price}`,
    // Written here rather than taken from the scraped copy, which quotes stale dollar prices.
    description: `${product.name} 공유 구독 가격(${price}), 공식 요금과의 차이, 결제 후 받는 순서와 주의 사항을 정리했습니다. 겜스고 할인코드 ${GAMSGO_CODE}.`,
    path: `/half/${product.slug}`,
  })
}

export default async function HalfProductPage({ params }: Props) {
  const { slug } = await params
  const product = await getProduct(slug)
  if (!product) notFound()

  const service = typeof product.service === 'object' ? product.service : null
  const from = `half:${product.slug}`
  const href = halfHref(product, from)
  const [rows, others, guides] = await Promise.all([
    service ? getPlanRows(from, { serviceIds: [service.id] }) : [],
    getHalfProducts({ category: product.category, limit: 7 }),
    getClient().then((payload) =>
      payload.find({
        collection: 'posts',
        where: { and: [...publishedWhere().and, { gamsgoProducts: { contains: product.id } }] },
        limit: 12,
        depth: 1,
        sort: '-publishedAt',
      }),
    ),
  ])
  const official = rows.filter((r) => r.monthlyPrice > 0 && r.currency === 'KRW')
  const cheapestOfficial = official.length ? Math.min(...official.map((r) => r.monthlyPrice)) : null
  const saving =
    product.monthlyPrice && cheapestOfficial && cheapestOfficial > product.monthlyPrice
      ? Math.round((1 - product.monthlyPrice / cheapestOfficial) * 100)
      : null
  const related = others.filter((p) => p.id !== product.id).slice(0, 6)
  const url = `${SITE_URL}/half/${product.slug}`

  return (
    <article className="half-product">
      {product.monthlyPrice ? (
        <JsonLd
          data={{
            '@type': 'Product',
            name: `${product.name} 공유 구독`,
            description: product.summary,
            url,
            image: product.logo ?? undefined,
            offers: {
              '@type': 'Offer',
              url,
              price: product.monthlyPrice,
              priceCurrency: 'KRW',
              priceSpecification: {
                '@type': 'UnitPriceSpecification',
                price: product.monthlyPrice,
                priceCurrency: 'KRW',
                unitCode: 'MON',
              },
              availability: 'https://schema.org/InStock',
              seller: { '@type': 'Organization', name: 'GamsGo' },
            },
          }}
        />
      ) : null}
      {product.faq?.length ? (
        <JsonLd
          data={{
            '@type': 'FAQPage',
            mainEntity: product.faq.map((item) => ({
              '@type': 'Question',
              name: item.q,
              acceptedAnswer: { '@type': 'Answer', text: item.a },
            })),
          }}
        />
      ) : null}
      <PhotoHead
        eyebrow={
          <Breadcrumbs
            items={[
              { name: '반값 구독', path: '/half' },
              { name: product.name, path: `/half/${product.slug}` },
            ]}
          />
        }
        lede={OFFICIAL[product.slug]?.lede ?? product.summary}
        photo={PHOTO[product.category]}
        title={OFFICIAL[product.slug]?.h1 ?? `${product.name} 반값 구독`}
      />
      <section className="section">
        <div className="frame frame--text">
          {OFFICIAL[product.slug] ? (
            <>
              <h2>{product.name} 공식 요금표</h2>
              <table className="official-price">
                <thead>
                  <tr>
                    <th>요금제</th>
                    <th>웹·Android (월)</th>
                    <th>아이폰 앱 (월, 참고)</th>
                    <th>포함 내용</th>
                  </tr>
                </thead>
                <tbody>
                  {OFFICIAL[product.slug].rows.map((r) => (
                    <tr key={r.plan}>
                      <td>{r.plan}</td>
                      <td>
                        <strong>{r.web}</strong>
                      </td>
                      <td>{r.ios}</td>
                      <td>{r.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p>
                <small>
                  {OFFICIAL[product.slug].checked} 확인 · VAT 포함 · 출처:{' '}
                  <a href={OFFICIAL[product.slug].sourceUrl} rel="noopener" target="_blank">
                    {OFFICIAL[product.slug].source}
                  </a>
                  . 결제 전 공식 페이지에서 최신 요금을 확인하세요.
                </small>
              </p>
              <h2>{product.name} 더 싸게: 공유 구독 가격</h2>
            </>
          ) : null}
          <div className="half-price">
            <div>
              <small>겜스고 월 환산가</small>
              <strong>{product.monthlyPrice ? formatPrice(product.monthlyPrice, 'KRW') : '겜스고에서 확인'}</strong>
              {cheapestOfficial ? (
                <span>
                  공식 최저 월 {formatPrice(cheapestOfficial, 'KRW')}
                  {saving ? ` → 약 ${saving}% 절약` : ''}
                </span>
              ) : null}
              <small>
                {formatDate(product.verifiedAt)} 확인
                {product.priceNote ? ` · ${product.priceNote}` : ''}
              </small>
            </div>
            <HalfButton href={href} label={`${product.name} 구독할인 받기`} />
          </div>
          <div className="half-code">
            <CopyCode />
          </div>

          <h2>이렇게 받아요</h2>
          <ol className="half-steps">
            <li>위 할인코드를 누르면 복사됩니다. 버튼으로 겜스고 상품 페이지에 들어가 기간을 고릅니다.</li>
            <li>결제 화면의 코드 입력칸에 할인코드를 붙여 넣고 할인 금액을 확인합니다. 주문 후에는 넣을 수 없습니다.</li>
            <li>결제하면 보통 몇 초 안에 로그인 정보가 주문 페이지와 메일로 옵니다.</li>
            <li>안내대로 로그인해 바로 씁니다. 접속이 막히면 겜스고 주문 페이지에서 교체나 환불을 신청합니다.</li>
          </ol>

          {product.features?.length ? (
            <>
              <h2>포함 내용</h2>
              <ul className="half-features">
                {product.features.map((f) => (
                  <li key={f.id ?? f.text}>{f.text}</li>
                ))}
              </ul>
            </>
          ) : null}

          {rows.length ? (
            <>
              <h2>{service?.name} 공식 요금과 비교</h2>
              <PlanTable rows={rows} showTabs={false} />
            </>
          ) : null}

          {product.faq?.length ? (
            <>
              <h2>자주 묻는 질문</h2>
              {product.faq.map((item) => (
                <details className="half-faq" key={item.id ?? item.q}>
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </>
          ) : null}

          <GamsgoIntro />

          <h2>꼭 알아 두세요</h2>
          <ul className="half-features">
            <li>공유 구독은 정식 요금제의 자리를 나눠 쓰는 방식이라 각 서비스 약관과 다를 수 있습니다.</li>
            <li>결제, 환불, 접속 문제는 이 사이트가 아니라 겜스고 고객센터(24시간)에서 처리합니다.</li>
            <li>가격은 {formatDate(product.verifiedAt)} 겜스고 목록 기준이며 기간과 옵션에 따라 다릅니다.</li>
          </ul>
          <div className="half-final">
            <HalfButton href={href} label={`${product.name} 구독할인 받기`} price={product.monthlyPrice} />
          </div>
          <p className="disclosure">
            이 페이지의 반값 구독 버튼은 제휴 링크이며, 구매 시 운영자가 수수료를 받습니다. 방문자가 추가로 내는
            금액은 없습니다.
          </p>
          <ShareBar card text={product.summary} title={`${product.name} 반값 구독`} url={url} />
        </div>
      </section>
      {guides.docs.length ? (
        <section className="section">
          <div className="frame">
            <h2>{product.name} 가격·할인 가이드</h2>
            <PostList posts={guides.docs} />
          </div>
        </section>
      ) : null}
      {related.length ? (
        <section className="section section--tone">
          <div className="frame">
            <h2>함께 많이 보는 {CATEGORY_LABEL[product.category]} 반값 구독</h2>
            <HalfGrid from={`half:${product.slug}:related`} products={related} />
            <Link className="text-link" href="/half">
              반값 구독 전체 보기
            </Link>
          </div>
        </section>
      ) : null}
    </article>
  )
}
