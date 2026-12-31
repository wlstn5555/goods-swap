
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { fetchUserShopApi, type UserShop } from '../utils/shopApi'
import { getCurrentUser } from '../utils/authStorage'
import { isTradeCompleted } from '../utils/tradePostStorage'

const categoryNames: Record<string, string> = {
  chiikawa: '치이카와',
  idol: '아이돌',
  kuji: '쿠지',
  anime: '애니',
  치이카와: '치이카와',
  아이돌: '아이돌',
  쿠지: '쿠지',
  애니: '애니',
}

const categoryColors: Record<string, string> = {
  chiikawa: 'bg-[#FCE8EF]',
  idol: 'bg-purple-50',
  kuji: 'bg-orange-50',
  anime: 'bg-blue-50',
  치이카와: 'bg-[#FCE8EF]',
  아이돌: 'bg-purple-50',
  쿠지: 'bg-orange-50',
  애니: 'bg-blue-50',
}

const trustBadgeColors: Record<string, string> = {
  '새싹 교환러': 'bg-green-50 text-green-600',
  '안심 교환러': 'bg-[#FDF4F8] text-[#D66A94]',
  '단골 교환러': 'bg-purple-50 text-purple-500',
  '베스트 교환러': 'bg-yellow-50 text-amber-500',
}

const trustBadgeEmoji: Record<string, string> = {
  '새싹 교환러': '🌱',
  '안심 교환러': '🌸',
  '단골 교환러': '💎',
  '베스트 교환러': '👑',
}

type ShopTab = 'goods' | 'reviews'

function formatDate(date: string): string {
  const parsed = new Date(date)

  if (Number.isNaN(parsed.getTime())) {
    return date
  }

  return parsed.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function StarRating({ rating }: { rating: number }) {
  const rounded = Math.max(0, Math.min(5, Math.round(rating)))

  return (
    <span
      className="text-base tracking-tight"
      aria-label={`별점 ${rating}점`}
    >
      <span className="text-[#D66A94]">
        {'★'.repeat(rounded)}
      </span>
      <span className="text-[#E9C6D5]">
        {'★'.repeat(5 - rounded)}
      </span>
    </span>
  )
}

function UserShopPage() {
  const { userId } = useParams()
  const currentUser = getCurrentUser()

  const [shop, setShop] = useState<UserShop | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [activeTab, setActiveTab] = useState<ShopTab>('goods')

  useEffect(() => {
    const loadShop = async () => {
      const parsedUserId = Number(userId)

      if (
        !userId ||
        !Number.isInteger(parsedUserId) ||
        parsedUserId <= 0
      ) {
        setShop(null)
        setErrorMessage('교환터를 찾을 수 없어요.')
        setIsLoading(false)
        return
      }

      try {
        setIsLoading(true)
        setErrorMessage('')

        const data = await fetchUserShopApi(parsedUserId)
        setShop(data)
      } catch (error) {
        console.error('교환터 조회 실패:', error)
        setShop(null)
        setErrorMessage(
          error instanceof Error
            ? error.message
            : '교환터를 불러오지 못했어요.',
        )
      } finally {
        setIsLoading(false)
      }
    }

    loadShop()
  }, [userId])

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-white">
        <p className="font-bold text-[#D66A94]">
          교환터를 불러오는 중이에요... 🌸
        </p>
      </div>
    )
  }

  if (!shop) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center bg-white px-4 text-center">
        <p className="text-5xl">🔎</p>
        <h1 className="mt-5 text-xl font-black text-[#1C1A1E]">
          교환터를 찾을 수 없어요.
        </h1>
        <p className="mt-2 text-sm text-gray-400">
          {errorMessage || '존재하지 않거나 탈퇴한 회원의 교환터예요.'}
        </p>
        <Link
          to="/"
          className="mt-6 inline-block rounded-full bg-[#D66A94] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#C25C86]"
        >
          홈으로 돌아가기
        </Link>
      </div>
    )
  }

  const isMyShop =
    !!currentUser &&
    Number(currentUser.id) === Number(shop.userId)

  const badgeClass =
    trustBadgeColors[shop.trustBadge] ?? 'bg-[#FDF4F8] text-[#D66A94]'
  const badgeEmoji = trustBadgeEmoji[shop.trustBadge] ?? '🌸'
  const averageRatingText = shop.averageRating.toFixed(1)

  return (
    <main className="min-h-screen bg-white px-4 py-8 text-[#1C1A1E] sm:px-5 sm:py-10">
      <div className="mx-auto max-w-5xl">
        <Link
          to="/"
          className="mb-5 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-[#D66A94]"
        >
          ← 홈으로 돌아가기
        </Link>

        <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-4 sm:gap-6">
            {shop.profileImage ? (
              <img
                src={shop.profileImage}
                alt={`${shop.nickname} 프로필`}
                className="h-20 w-20 shrink-0 rounded-full border-2 border-gray-100 object-cover sm:h-24 sm:w-24"
              />
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#FCE8EF] text-4xl sm:h-24 sm:w-24 sm:text-5xl">
                🌸
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[11px] font-bold tracking-[0.14em] text-[#D66A94]">
                  GOODS SWAP 교환터
                </p>
                {isMyShop && (
                  <span className="rounded-full bg-[#FDF4F8] px-2.5 py-0.5 text-[11px] font-bold text-[#D66A94]">
                    내 교환터
                  </span>
                )}
              </div>

              <h1 className="mt-1 break-keep text-2xl font-black text-[#1C1A1E] sm:text-3xl">
                {shop.nickname}님의 교환터
              </h1>

              <span
                className={`mt-3 inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${badgeClass}`}
              >
                <span>{badgeEmoji}</span>
                <span>{shop.trustBadge}</span>
              </span>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-4">
            <div className="rounded-2xl border border-gray-100 bg-[#FAF9FB] px-2 py-4 text-center">
              <p className="text-[11px] font-semibold text-gray-400 sm:text-xs">
                평균 별점
              </p>
              <p className="mt-1 text-lg font-black text-[#D66A94] sm:text-2xl">
                ★ {averageRatingText}
              </p>
              <p className="mt-0.5 text-[10px] text-gray-400 sm:text-[11px]">
                후기 {shop.reviewCount}개
              </p>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-[#FAF9FB] px-2 py-4 text-center">
              <p className="text-[11px] font-semibold text-gray-400 sm:text-xs">
                교환 완료
              </p>
              <p className="mt-1 text-lg font-black text-[#1C1A1E] sm:text-2xl">
                {shop.completedTradeCount}회
              </p>
              <p className="mt-0.5 text-[10px] text-gray-400 sm:text-[11px]">
                완료된 거래
              </p>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-[#FAF9FB] px-2 py-4 text-center">
              <p className="text-[11px] font-semibold text-gray-400 sm:text-xs">
                등록 굿즈
              </p>
              <p className="mt-1 text-lg font-black text-[#1C1A1E] sm:text-2xl">
                {shop.posts.length}개
              </p>
              <p className="mt-0.5 text-[10px] text-gray-400 sm:text-[11px]">
                교환 중인 굿즈
              </p>
            </div>
          </div>
        </section>

        <div className="mt-6 flex gap-2 rounded-full border border-gray-100 bg-white p-1.5 sm:w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('goods')}
            className={`flex-1 rounded-full px-5 py-2.5 text-sm font-bold transition sm:flex-none sm:px-7 ${
              activeTab === 'goods'
                ? 'bg-[#D66A94] text-white'
                : 'text-gray-400 hover:text-[#D66A94]'
            }`}
          >
            등록한 굿즈 {shop.posts.length}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('reviews')}
            className={`flex-1 rounded-full px-5 py-2.5 text-sm font-bold transition sm:flex-none sm:px-7 ${
              activeTab === 'reviews'
                ? 'bg-[#D66A94] text-white'
                : 'text-gray-400 hover:text-[#D66A94]'
            }`}
          >
            교환 후기 {shop.reviewCount}
          </button>
        </div>

        {activeTab === 'goods' ? (
          shop.posts.length === 0 ? (
            <div className="mt-6 rounded-3xl border border-gray-100 bg-white px-6 py-16 text-center">
              <div className="text-5xl">🎁</div>
              <h3 className="mt-5 font-bold text-[#1C1A1E]">
                아직 등록한 굿즈가 없어요.
              </h3>
              <p className="mt-2 text-sm text-gray-400">
                새로운 교환 굿즈를 기다려 주세요!
              </p>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {shop.posts.map((post) => (
                <Link
                  key={post.id}
                  to={`/product/${post.id}`}
                  className="relative block overflow-hidden rounded-3xl border border-gray-100 bg-white transition hover:-translate-y-1 hover:border-gray-200 hover:shadow-md"
                >
                  {isTradeCompleted(post) && (
                    <span className="pointer-events-none absolute left-3 top-3 z-10 rounded-full bg-[#1C1A1E] px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
                      교환 완료
                    </span>
                  )}

                  <div
                    className={`flex aspect-square items-center justify-center overflow-hidden ${
                      categoryColors[post.category] ?? 'bg-[#FCE8EF]'
                    }`}
                  >
                    {post.images[0] ? (
                      <img
                        src={post.images[0]}
                        alt={post.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-7xl">🎁</span>
                    )}
                  </div>

                  <div className="p-4">
                    <span className="text-xs font-bold text-[#D66A94]">
                      {categoryNames[post.category] ?? post.category}
                    </span>

                    <h3 className="mt-2 truncate font-bold text-[#1C1A1E]">
                      {post.title}
                    </h3>

                    <p className="mt-2 truncate text-xs text-gray-500">
                      교환 희망: {post.wanted}
                    </p>

                    <p className="mt-3 text-xs text-gray-400">
                      {post.location
                        ? `📍 ${post.location}`
                        : '📦 택배 거래'}
                    </p>

                    <div className="mt-3 flex items-center gap-1 border-t border-gray-100 pt-3 text-xs font-semibold text-[#D66A94]">
                      <span>👥</span>
                      <span>신청 {post.applicationCount ?? 0}명</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )
        ) : shop.reviews.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-gray-100 bg-white px-6 py-16 text-center">
            <div className="text-5xl">💌</div>
            <h3 className="mt-5 font-bold text-[#1C1A1E]">
              아직 작성된 교환 후기가 없어요.
            </h3>
            <p className="mt-2 text-sm text-gray-400">
              교환을 완료한 상대방이 후기를 남기면 여기에 보여요.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            {shop.reviews.map((review) => (
              <article
                key={review.id}
                className="rounded-2xl border border-gray-100 bg-white p-5"
              >
                <div className="flex items-center justify-between gap-3">
                  <StarRating rating={review.rating} />

                  <span className="text-xs text-gray-400">
                    {formatDate(review.createdAt)}
                  </span>
                </div>

                <p className="mt-2 text-sm font-bold text-[#1C1A1E]">
                  {review.reviewerNickname}님
                </p>

                <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-gray-600">
                  {review.content}
                </p>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}

export default UserShopPage
