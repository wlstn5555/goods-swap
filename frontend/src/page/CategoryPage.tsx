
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
    emoji: string
    subtitle: string
    description: string
    banner: string
  }
> = {
  chiikawa: {
    name: '치이카와',
    emoji: '🐰',
    subtitle: '작고 소중한 귀여움을 나눠요',
    description:
      '치이카와, 하치와레, 우사기까지! 좋아하는 캐릭터 굿즈를 찾아보세요.',
    banner: 'from-pink-100 via-rose-100 to-orange-100',
  },
  idol: {
    name: '아이돌',
    emoji: '🎤',
    subtitle: '나의 최애를 더 가까이',
    description:
      '포토카드, 앨범, 공식 특전까지 다양한 아이돌 굿즈를 교환해요.',
    banner: 'from-purple-100 via-pink-100 to-indigo-100',
  },
  kuji: {
    name: '쿠지',
    emoji: '🎁',
    subtitle: '두근두근 랜덤 경품 교환',
    description:
      'A상부터 라스트원까지! 원하는 쿠지 경품을 찾아보세요.',
    banner: 'from-orange-100 via-yellow-100 to-rose-100',
  },
  anime: {
    name: '애니',
    emoji: '🌸',
    subtitle: '좋아하는 작품의 굿즈를 한곳에',
    description:
      '피규어, 아크릴 스탠드, 키링 등 애니 굿즈를 만나보세요.',
    banner: 'from-blue-100 via-purple-100 to-pink-100',
  },
}

const categoryKeys: Record<string, string> = {
  치이카와: 'chiikawa',
  아이돌: 'idol',
  쿠지: 'kuji',
  애니: 'anime',
}

function CategoryPage() {
  const { categoryId } = useParams()
  const navigate = useNavigate()

  const [search, setSearch] = useState('')
  const [posts, setPosts] = useState<TradePost[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [jjimPostIds, setJjimPostIds] = useState<number[]>([])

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
    if (!categoryId) return []

    return posts.filter((post) => {
      const postCategory = categoryKeys[post.category] ?? post.category
      const matchesCategory = postCategory === categoryId

      const keyword = search.trim().toLowerCase()

      const matchesSearch =
        !keyword ||
        `${post.title} ${post.wanted} ${post.authorNickname ?? ''}`
          .toLowerCase()
          .includes(keyword)

      return matchesCategory && matchesSearch
    })
  }, [posts, categoryId, search])

  const category = categoryId
    ? categoryData[categoryId]
    : undefined

  // 찜하기
  const handleJjim = async (postId: number) => {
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
      <main className="flex min-h-[60vh] flex-col items-center justify-center px-5 text-center">
        <p className="text-5xl">🔍</p>
        <h2 className="mt-5 text-2xl font-black">
          카테고리를 찾을 수 없어요.
        </h2>
        <Link to="/" className="mt-5 font-bold text-[#E78BAE]">
          홈으로 돌아가기 →
        </Link>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-[#FFF9F5] text-[#51434A]">
      <section className={`bg-gradient-to-br ${category.banner}`}>
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-5 py-16 text-center md:flex-row md:py-24 md:text-left">
          <div>
            <Link
              to="/"
              className="text-sm font-bold text-[#9B7887] hover:text-[#E78BAE]"
            >
              ← GOODS SWAP 홈
            </Link>

            <p className="mt-8 font-bold text-[#E78BAE]">
              CATEGORY COLLECTION
            </p>

            <h1 className="mt-3 text-4xl font-black md:text-6xl">
              {category.name} 굿즈
            </h1>

            <h2 className="mt-4 text-lg font-bold md:text-xl">
              {category.subtitle}
            </h2>

            <p className="mt-3 max-w-xl text-sm leading-7 text-gray-600">
              {category.description}
            </p>
          </div>

          <div className="flex h-48 w-48 shrink-0 items-center justify-center rounded-full bg-white/60 shadow-sm md:h-64 md:w-64">
            <span className="text-8xl md:text-9xl">
              {category.emoji}
            </span>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-bold text-[#E78BAE]">TRADE GOODS</p>
            <h2 className="mt-2 text-3xl font-black">
              {category.name} 교환 게시글
            </h2>
            <p className="mt-2 text-sm text-gray-400">
              마음에 드는 굿즈를 찾아보세요.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-pink-100 bg-white px-5 py-3 focus-within:border-pink-300">
            <span aria-hidden="true">🔍</span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="제목·작성자·희망 굿즈 검색"
              aria-label={`${category.name} 교환 게시글 검색`}
              className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400 md:w-52"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="검색어 지우기"
                className="shrink-0 px-1 text-lg leading-none text-gray-400 transition hover:text-[#E78BAE]"
              >
                ×
              </button>
            )}
          </div>
        </div>

        <div className="mt-8 flex items-center justify-between">
          <p className="text-sm text-gray-500">
            총{' '}
            <strong className="text-[#E78BAE]">
              {isLoading ? '-' : filteredProducts.length}
            </strong>
            개의 게시글
          </p>

          <Link
            to="/create"
            className="rounded-full bg-pink-400 px-4 py-2 text-xs font-bold text-white transition hover:bg-pink-500"
          >
            + 교환 글쓰기
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {isLoading ? (
            <div className="col-span-full py-16 text-center">
              <p className="text-4xl">🌸</p>
              <p className="mt-4 font-bold text-[#E78BAE]">
                게시글을 불러오는 중이에요...
              </p>
            </div>
          ) : (
            <>
              {filteredProducts.map((product) => {
                const isJjim = jjimPostIds.includes(product.id)

                const authorNickname =
                  product.authorNickname ?? '굿즈 스왑 회원'

                return (
                  <div
                    key={product.id}
                    className="group relative overflow-hidden rounded-3xl border border-pink-100 bg-white transition hover:-translate-y-1 hover:shadow-lg"
                  >
                    {isTradeCompleted(product) && (
                      <span className="pointer-events-none absolute left-3 top-3 z-10 rounded-full bg-[#493C42] px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
                        교환 완료
                      </span>
                    )}

                    <Link
                      to={`/product/${product.id}`}
                      className="block"
                    >
                      <div className="flex aspect-square items-center justify-center overflow-hidden bg-pink-50">
                        {product.images.length > 0 ? (
                          <img
                            src={product.images[0]}
                            alt={product.title}
                            className="h-full w-full object-cover transition group-hover:scale-105"
                          />
                        ) : (
                          <span className="text-7xl transition group-hover:scale-110">
                            🎁
                          </span>
                        )}
                      </div>

                      <div className="p-4">
                        <div className="mb-3 flex min-w-0 items-center gap-2">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-pink-100 text-sm">
                            {product.authorProfileImage ? (
                              <img
                                src={product.authorProfileImage}
                                alt={`${authorNickname} 프로필`}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              '🌸'
                            )}
                          </div>

                          <span className="truncate text-xs font-semibold text-gray-500">
                            {authorNickname}
                          </span>
                        </div>

                        <span className="text-xs font-bold text-[#E78BAE]">
                          {category.name}
                        </span>

                        <h3 className="mt-2 truncate font-bold">
                          {product.title}
                        </h3>

                        <p className="mt-2 truncate text-xs text-gray-500">
                          교환 희망: {product.wanted}
                        </p>

                        <p className="mt-3 truncate text-xs text-gray-400">
                          📍 {product.location || '지역 미입력'}
                        </p>

                        <div className="mt-3 flex items-center justify-between border-t border-pink-50 pt-3">
                          <span className="text-xs text-gray-400">
                            {product.createdAt}
                          </span>
                          <span className="text-xs font-bold text-[#E78BAE]">
                            👥 신청 {product.applicationCount ?? 0}명
                          </span>
                        </div>
                      </div>
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleJjim(product.id)}
                      aria-label={isJjim ? '찜 취소' : '찜하기'}
                      title={isJjim ? '찜 취소' : '찜하기'}
                      className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-2xl shadow-md transition hover:scale-110"
                    >
                      <span
                        className={
                          isJjim ? 'text-pink-500' : 'text-gray-400'
                        }
                      >
                        {isJjim ? '♥' : '♡'}
                      </span>
                    </button>
                  </div>
                )
              })}

              {filteredProducts.length === 0 && (
                <div className="col-span-full py-16 text-center">
                  <p className="text-5xl">📦</p>
                  <p className="mt-4 font-bold text-[#51434A]">
                    아직 등록된 굿즈가 없어요.
                  </p>
                  <p className="mt-2 text-sm text-gray-400">
                    다른 검색어를 입력하거나 첫 번째 교환 글을 등록해 보세요.
                  </p>
                  <Link
                    to="/create"
                    className="mt-5 inline-block rounded-full bg-pink-400 px-6 py-3 text-sm font-bold text-white hover:bg-pink-500"
                  >
                    교환 글 작성하기
                  </Link>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </main>
  )
}

export default CategoryPage
