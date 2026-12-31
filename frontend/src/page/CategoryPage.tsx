
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { fetchMyJjimsApi, toggleJjimApi } from '../utils/jjimApi'
import { createNotification } from '../utils/notificationStorage'
import { getCurrentUser } from '../utils/authStorage'
import { isTradeCompleted, type TradePost } from '../utils/tradePostStorage'
import { fetchTradePosts } from '../utils/tradePostApi'

const categoryData: Record<
  string,
  {
    name: string
    description: string
  }
> = {
  chiikawa: {
    name: '치이카와',
    description:
      '치이카와, 하치와레, 우사기까지! 좋아하는 캐릭터 굿즈를 찾아보세요.',
  },
  idol: {
    name: '아이돌',
    description:
      '포토카드, 앨범, 공식 특전까지 다양한 아이돌 굿즈를 교환해요.',
  },
  kuji: {
    name: '쿠지',
    description:
      'A상부터 라스트원까지! 원하는 쿠지 경품을 찾아보세요.',
  },
  anime: {
    name: '애니',
    description:
      '피규어, 아크릴 스탠드, 키링 등 애니 굿즈를 만나보세요.',
  },
}

const categoryTabs: { key: string; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: 'chiikawa', label: '치이카와' },
  { key: 'idol', label: '아이돌' },
  { key: 'kuji', label: '쿠지' },
  { key: 'anime', label: '애니' },
]

const categoryKeys: Record<string, string> = {
  치이카와: 'chiikawa',
  아이돌: 'idol',
  쿠지: 'kuji',
  애니: 'anime',
}

function MagnifierIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  )
}

function PackageIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
    </svg>
  )
}

function PinIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  )
}

function HeartIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  )
}

function SpinnerIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={className}
    >
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="3"
        className="opacity-25"
      />
      <path
        d="M12 2a10 10 0 0 1 10 10"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  )
}

function CategoryPage() {
  const { categoryId } = useParams()
  const navigate = useNavigate()

  const [search, setSearch] = useState('')
  const [posts, setPosts] = useState<TradePost[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [jjimPostIds, setJjimPostIds] = useState<number[]>([])

  const categoryKey = categoryId ? categoryKeys[categoryId] ?? categoryId : ''
  const category = categoryKey ? categoryData[categoryKey] : undefined

  // 백엔드에서 게시글 불러오기
  useEffect(() => {
    const loadPosts = async () => {
      try {
        setIsLoading(true)

        const data = await fetchTradePosts()
        setPosts(data)

        const jjimIds: number[] = await fetchMyJjimsApi().catch((): number[] => [])
        setJjimPostIds(jjimIds)
      } catch (error) {
        console.error('카테고리 게시글 조회 실패:', error)
        alert('게시글을 불러오지 못했어요. 다시 시도해 주세요.')
      } finally {
        setIsLoading(false)
      }
    }

    loadPosts()
  }, [])

  // 카테고리와 검색어에 맞게 게시글 필터링
  const filteredProducts = useMemo(() => {
    if (!categoryKey) return []

    return posts.filter((post) => {
      const postCategory = categoryKeys[post.category] ?? post.category
      const matchesCategory = postCategory === categoryKey

      const keyword = search.trim().toLowerCase()

      const matchesSearch =
        !keyword ||
        `${post.title} ${post.wanted} ${post.authorNickname ?? ''}`
          .toLowerCase()
          .includes(keyword)

      return matchesCategory && matchesSearch
    })
  }, [posts, categoryKey, search])

  // 찜하기
  const handleJjim = async (
    event: React.MouseEvent<HTMLButtonElement>,
    postId: number,
  ) => {
    event.preventDefault()
    event.stopPropagation()

    const user = getCurrentUser()

    if (!user) {
      alert('로그인 후 찜할 수 있어요.')
      navigate('/login')
      return
    }

    try {
      const result = await toggleJjimApi(postId)

      setJjimPostIds((previous) =>
        result.jjimed
          ? previous.includes(postId)
            ? previous
            : [...previous, postId]
          : previous.filter((id) => id !== postId),
      )

      // 새로 찜한 경우에만 게시글 작성자에게 익명 알림
      if (result.jjimed) {
        const targetPost = posts.find((post) => post.id === postId)

        if (targetPost?.userId && targetPost.userId !== user.id) {
          createNotification({
            userId: targetPost.userId,
            type: 'new_jjim',
            title: '새로운 찜 알림',
            message: '누군가 회원님의 게시글을 찜했어요!',
            link: `/product/${postId}`,
          })
        }
      }
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : '찜 처리에 실패했어요. 다시 시도해 주세요.',
      )
    }
  }

  if (!category) {
    return (
      <main className="flex min-h-[60vh] flex-col items-center justify-center bg-white px-5 text-center text-[#1C1A1E]">
        <MagnifierIcon className="mx-auto h-9 w-9 text-[#D8C8D2]" />
        <h2 className="mt-4 text-base font-extrabold">
          카테고리를 찾을 수 없어요.
        </h2>
        <Link
          to="/"
          className="mt-5 inline-block rounded-full bg-[#D66A94] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#C25C86]"
        >
          홈으로 돌아가기
        </Link>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-white text-[#1C1A1E]">
      <div className="mx-auto max-w-7xl px-4 pb-16 pt-4 md:px-6 md:pt-6">
        {/* 검색바 */}
        <div className="flex items-center gap-2.5 rounded-xl border border-gray-100 bg-[#F6F6F8] px-3.5 py-2.5 transition focus-within:border-[#D66A94] focus-within:bg-white">
          <MagnifierIcon className="h-4 w-4 shrink-0 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="제목·작성자·희망 굿즈 검색"
            aria-label={`${category.name} 교환 게시글 검색`}
            className="w-full min-w-0 bg-transparent text-sm text-[#1C1A1E] outline-none placeholder:text-gray-400"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="검색어 지우기"
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-lg leading-none text-gray-400 transition hover:bg-gray-100 hover:text-[#D66A94]"
            >
              ×
            </button>
          )}
        </div>

        {/* 밑줄 탭 카테고리 전환 */}
        <div
          role="navigation"
          aria-label="카테고리 전환"
          className="mt-1 flex items-center gap-5 overflow-x-auto border-b border-gray-100"
        >
          {categoryTabs.map((tab) => {
            const isActive = tab.key === categoryKey

            return (
              <Link
                key={tab.key}
                to={tab.key === 'all' ? '/' : `/category/${tab.key}`}
                aria-current={isActive ? 'page' : undefined}
                className={`-mb-px whitespace-nowrap border-b-2 pb-2.5 pt-3 text-sm font-bold transition ${
                  isActive
                    ? 'border-[#D66A94] text-[#1C1A1E]'
                    : 'border-transparent text-gray-400 hover:text-[#1C1A1E]'
                }`}
              >
                {tab.label}
              </Link>
            )
          })}
        </div>

        {/* 섹션 타이틀 + 글쓰기 */}
        <div className="mt-5 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-base font-extrabold tracking-tight text-[#1C1A1E] md:text-lg">
              {category.name} 교환글
            </h2>
            <p className="mt-1 text-xs text-gray-500 md:text-sm">
              {category.description}
            </p>
          </div>

          <Link
            to="/create"
            className="shrink-0 whitespace-nowrap text-xs font-bold text-[#D66A94] transition hover:text-[#B8507A]"
          >
            + 글쓰기
          </Link>
        </div>

        {!isLoading && (
          <p className="mt-2.5 text-xs text-gray-500">
            {search.trim() ? (
              <>
                조건에 맞는 교환글{' '}
                <strong className="font-bold text-[#D66A94]">
                  {filteredProducts.length}
                </strong>
                개
              </>
            ) : (
              <>
                총{' '}
                <strong className="font-bold text-[#D66A94]">
                  {filteredProducts.length}
                </strong>
                개의 게시글
              </>
            )}
          </p>
        )}

        {isLoading ? (
          <div
            role="status"
            className="mt-4 rounded-2xl border border-gray-100 bg-[#FAF9FB] px-6 py-14 text-center"
          >
            <SpinnerIcon className="mx-auto h-6 w-6 animate-spin text-[#D66A94]" />
            <p className="mt-3 text-sm font-semibold text-gray-500">
              게시글을 불러오는 중이에요...
            </p>
          </div>
        ) : filteredProducts.length === 0 ? (
          search.trim() ? (
            <div className="mt-4 rounded-2xl border border-gray-100 bg-[#FAF9FB] px-6 py-14 text-center">
              <MagnifierIcon className="mx-auto h-8 w-8 text-[#D8C8D2]" />
              <h3 className="mt-4 text-sm font-bold text-[#1C1A1E]">
                조건에 맞는 교환글이 없어요.
              </h3>
              <p className="mt-1.5 text-xs text-gray-500">
                검색어를 바꿔 보세요.
              </p>
              <button
                type="button"
                onClick={() => setSearch('')}
                className="mt-5 inline-block rounded-full border border-[#E9C6D5] bg-white px-5 py-2.5 text-xs font-bold text-[#D66A94] transition hover:bg-[#FDF4F8]"
              >
                검색어 지우기
              </button>
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-gray-100 bg-[#FAF9FB] px-6 py-14 text-center">
              <PackageIcon className="mx-auto h-9 w-9 text-[#D8C8D2]" />
              <h3 className="mt-4 text-sm font-bold text-[#1C1A1E]">
                아직 등록된 굿즈가 없어요.
              </h3>
              <p className="mt-1.5 text-xs text-gray-500">
                첫 번째 교환 게시글을 작성해 보세요!
              </p>
              <Link
                to="/create"
                className="mt-5 inline-block rounded-full bg-[#D66A94] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#C25C86]"
              >
                게시글 작성하기
              </Link>
            </div>
          )
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3.5 md:mt-5 md:grid-cols-4 md:gap-5">
            {filteredProducts.map((product) => {
              const isJjim = jjimPostIds.includes(product.id)
              const isCompleted = isTradeCompleted(product)
              const locationLabel = product.location
                ? product.location
                : '택배 거래'
              const isDelivery = locationLabel === '택배 거래'

              return (
                <article
                  key={product.id}
                  className="group relative min-w-0"
                >
                  <Link to={`/product/${product.id}`} className="block">
                    <div className="relative aspect-square overflow-hidden rounded-2xl border border-gray-100 bg-[#FAF9FB]">
                      {product.images[0] ? (
                        <img
                          src={product.images[0]}
                          alt={product.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <PackageIcon className="h-10 w-10 text-[#E3D6DE]" />
                        </div>
                      )}

                      {isCompleted && (
                        <>
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-white/45"
                          />
                          <span className="absolute left-2.5 top-2.5 rounded-md bg-[#3F363C]/85 px-2 py-1 text-[10px] font-bold leading-none text-white">
                            교환 완료
                          </span>
                        </>
                      )}
                    </div>

                    <div className="mt-2.5 px-0.5 pb-1">
                      <p className="text-[11px] font-bold leading-none text-[#D66A94]">
                        {category.name}
                      </p>

                      <h3 className="mt-1.5 truncate text-[13px] font-bold leading-snug text-[#1C1A1E] md:text-sm">
                        {product.title}
                      </h3>

                      <p className="mt-1 truncate text-[11px] text-gray-500 md:text-xs">
                        희망 · {product.wanted}
                      </p>

                      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-gray-100 pt-2">
                        <span className="flex min-w-0 items-center gap-1 text-[11px] font-medium text-gray-500">
                          {isDelivery ? (
                            <PackageIcon className="h-3 w-3 shrink-0" />
                          ) : (
                            <PinIcon className="h-3 w-3 shrink-0" />
                          )}
                          <span className="truncate">{locationLabel}</span>
                        </span>

                        <span
                          className={`shrink-0 text-[11px] font-bold ${
                            isCompleted ? 'text-gray-400' : 'text-[#D66A94]'
                          }`}
                        >
                          신청 {product.applicationCount ?? 0}명
                        </span>
                      </div>
                    </div>
                  </Link>

                  <button
                    type="button"
                    onClick={(event) => handleJjim(event, product.id)}
                    aria-label={isJjim ? '찜 취소' : '찜하기'}
                    aria-pressed={isJjim}
                    title={isJjim ? '찜 취소' : '찜하기'}
                    className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 shadow-sm ring-1 ring-black/5 transition hover:scale-105"
                  >
                    <HeartIcon
                      className={`h-4 w-4 transition ${
                        isJjim
                          ? 'fill-[#D66A94] stroke-[#D66A94]'
                          : 'fill-none stroke-gray-400'
                      }`}
                    />
                  </button>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </main>
  )
}

export default CategoryPage
