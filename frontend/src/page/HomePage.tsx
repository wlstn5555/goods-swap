
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { isTradeCompleted, type TradePost } from '../utils/tradePostStorage'
import { fetchTradePosts } from '../utils/tradePostApi'
import {
  fetchMyJjimsApi,
  toggleJjimApi,
} from '../utils/jjimApi'
import { createNotification } from '../utils/notificationStorage'
import {
  getCurrentUser,
} from '../utils/authStorage'

const categories = [
  {
    name: '치이카와',
    description: '귀여운 캐릭터 굿즈',
    emoji: '🐰',
    path: '/category/chiikawa',
  },
  {
    name: '아이돌',
    description: '포토카드 · 앨범 · 특전',
    emoji: '🎤',
    path: '/category/idol',
  },
  {
    name: '쿠지',
    description: '제일복권 · 랜덤 경품',
    emoji: '🎁',
    path: '/category/kuji',
  },
  {
    name: '애니',
    description: '애니메이션 굿즈',
    emoji: '🌸',
    path: '/category/anime',
  },
]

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
  chiikawa: 'bg-pink-100',
  idol: 'bg-purple-100',
  kuji: 'bg-orange-100',
  anime: 'bg-blue-100',
  치이카와: 'bg-pink-100',
  아이돌: 'bg-purple-100',
  쿠지: 'bg-orange-100',
  애니: 'bg-blue-100',
}

function HomePage() {
  const navigate = useNavigate()

  const [posts, setPosts] = useState<TradePost[]>([])
  const [jjimPostIds, setJjimPostIds] = useState<number[]>([])
  const [profileRefresh] = useState(0)
  const [isLoadingPosts, setIsLoadingPosts] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
  const loadPosts = async () => {
    try {
      const savedPosts = await fetchTradePosts()
      setPosts(savedPosts)

      const jjimIds: number[] = await fetchMyJjimsApi().catch((): number[] => [])
      setJjimPostIds(jjimIds)
    } catch (error) {
      console.error('게시글 불러오기 실패:', error)
      alert('게시글을 불러오지 못했어요. 다시 시도해 주세요.')
    } finally {
      setIsLoadingPosts(false)
    }
  }

  loadPosts()

  window.addEventListener('storage', loadPosts)

  return () => {
    window.removeEventListener('storage', loadPosts)
  }
}, [])

  // 제목·작성자 닉네임·희망 굿즈 키워드로 실시간 필터링
  const filteredPosts = useMemo(() => {
    const keyword = search.trim().toLowerCase()

    if (!keyword) return posts

    return posts.filter((post) => {
      const target =
        `${post.title ?? ''} ${post.authorNickname ?? ''} ${post.wanted ?? ''}`.toLowerCase()

      return target.includes(keyword)
    })
  }, [posts, search])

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

  void profileRefresh

  return (
    <main className="min-h-screen bg-[#FFF9F5] text-[#51434A]">
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 md:grid-cols-2 md:py-24">
        <div>
          <span className="inline-block rounded-full bg-pink-100 px-4 py-2 text-sm font-bold text-pink-500">
            ✨ 덕질하는 우리들의 교환 공간
          </span>

          <h1 className="mt-6 text-4xl font-black leading-tight md:text-6xl">
            내가 가진 굿즈로
            <br />
            <span className="text-[#E78BAE]">원하는 굿즈</span>를
            <br />
            만나보세요!
          </h1>

          <p className="mt-5 leading-7 text-gray-500">
            소중하게 모은 굿즈, 이제 서로 교환해 봐요.
            <br />
            나에게 필요한 굿즈를 새로운 주인과 연결해 드려요.
          </p>

          <Link
            to="/create"
            className="mt-8 inline-block rounded-full bg-[#F5A8C7] px-8 py-4 font-bold text-white shadow-lg shadow-pink-100 transition hover:-translate-y-1 hover:bg-[#E78BAE]"
          >
            교환 게시글 작성하기 →
          </Link>
        </div>

        <div className="flex min-h-72 items-center justify-center rounded-[3rem] bg-gradient-to-br from-pink-100 via-purple-100 to-yellow-100 p-8">
          <div className="text-center">
            <div className="text-8xl">🎀</div>
            <p className="mt-5 text-xl font-black text-pink-500">
              YOUR GOODS, YOUR WISH!
            </p>
            <p className="mt-2 text-sm text-pink-400">
              소중한 굿즈를 서로 교환해요 ♡
            </p>
          </div>
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-5">
          <div className="text-center">
            <p className="font-bold text-[#E78BAE]">CATEGORY</p>
            <h2 className="mt-2 text-3xl font-black">
              어떤 굿즈를 찾으세요?
            </h2>
            <p className="mt-3 text-sm text-gray-400">
              취향에 맞는 카테고리를 골라보세요.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4">
            {categories.map((category) => (
              <Link
                key={category.name}
                to={category.path}
                className="rounded-3xl border border-pink-100 bg-[#FFF9F5] p-6 text-center transition hover:-translate-y-2 hover:border-pink-300 hover:shadow-lg"
              >
                <div className="text-5xl">{category.emoji}</div>
                <h3 className="mt-4 font-black">{category.name}</h3>
                <p className="mt-1 text-xs text-gray-400">
                  {category.description}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section id="products" className="mx-auto max-w-7xl px-5 py-16">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-bold text-[#E78BAE]">TRADE GOODS</p>
            <h2 className="mt-2 text-3xl font-black">
              새로운 교환 게시글
            </h2>
            <p className="mt-2 text-sm text-gray-400">
              다른 덕후들은 어떤 굿즈를 교환할까요?
            </p>
          </div>

          <div className="flex w-full items-center gap-2 rounded-full border border-pink-100 bg-white px-5 py-3 focus-within:border-[#E78BAE] md:w-80">
            <span aria-hidden="true">🔍</span>
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="제목·작성자·희망 굿즈 검색"
              aria-label="교환 게시글 검색"
              className="w-full bg-transparent text-sm text-[#51434A] outline-none placeholder:text-gray-400"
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

        {isLoadingPosts ? (
          <div className="mt-8 rounded-3xl border border-pink-100 bg-white px-6 py-16 text-center">
            <div className="text-5xl">⏳</div>
            <h3 className="mt-5 font-bold text-[#51434A]">
              게시글을 불러오는 중이에요...
            </h3>
            <p className="mt-2 text-sm text-gray-400">
              잠시만 기다려 주세요!
            </p>
          </div>
        ) : posts.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-pink-100 bg-white px-6 py-16 text-center">
            <div className="text-5xl">📦</div>
            <h3 className="mt-5 font-bold text-[#51434A]">
              아직 등록된 교환 게시글이 없어요.
            </h3>
            <p className="mt-2 text-sm text-gray-400">
              첫 번째 교환 게시글을 작성해 보세요!
            </p>
            <Link
              to="/create"
              className="mt-6 inline-block rounded-full bg-pink-400 px-6 py-3 text-sm font-bold text-white hover:bg-pink-500"
            >
              게시글 작성하기
            </Link>
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-pink-100 bg-white px-6 py-16 text-center">
            <div className="text-5xl">🔍</div>
            <h3 className="mt-5 font-bold text-[#51434A]">
              검색 결과가 없어요.
            </h3>
            <p className="mt-2 text-sm text-gray-400">
              다른 검색어를 입력하거나 검색어를 지워 보세요.
            </p>
            <button
              type="button"
              onClick={() => setSearch('')}
              className="mt-6 inline-block rounded-full bg-pink-400 px-6 py-3 text-sm font-bold text-white hover:bg-pink-500"
            >
              검색어 지우기
            </button>
          </div>
        ) : (
          <>
            {search.trim() && (
              <p className="mt-6 text-sm text-gray-500">
                <strong className="text-[#E78BAE]">
                  &lsquo;{search.trim()}&rsquo;
                </strong>{' '}
                검색 결과 {filteredPosts.length}개
              </p>
            )}

            <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
              {filteredPosts.map((post) => {
              const isJjim = jjimPostIds.includes(post.id)

              const authorNickname = post.authorNickname ?? '굿즈 스왑 회원'

              return (
                <div
                  key={post.id}
                  className="relative overflow-hidden rounded-3xl border border-pink-100 bg-white transition hover:-translate-y-1 hover:shadow-lg"
                >
                  {isTradeCompleted(post) && (
                    <span className="pointer-events-none absolute left-3 top-3 z-10 rounded-full bg-[#493C42] px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
                      교환 완료
                    </span>
                  )}

                  <Link
                    to={`/product/${post.id}`}
                    className="block"
                  >
                    <div
                      className={`flex aspect-square items-center justify-center overflow-hidden ${
                        categoryColors[post.category] ?? 'bg-pink-100'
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
                      <div className="mb-3 flex min-w-0 items-center gap-2">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-pink-100 text-sm">
                          {post.authorProfileImage ? (
                            <img
                              src={post.authorProfileImage}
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
                        {categoryNames[post.category] ?? post.category}
                      </span>

                      <h3 className="mt-2 truncate font-bold">
                        {post.title}
                      </h3>

                      <p className="mt-2 truncate text-xs text-gray-500">
                        교환 희망: {post.wanted}
                      </p>

                      <p className="mt-3 text-xs text-gray-400">
                        {post.location ? `📍 ${post.location}` : '📦 택배 거래'}
                      </p>

                      <div className="mt-3 flex items-center gap-1 border-t border-pink-50 pt-3 text-xs font-semibold text-[#E78BAE]">
                        <span>👥</span>
                        <span>
                          신청 {post.applicationCount ?? 0}명
                        </span>
                      </div>
                    </div>
                  </Link>

                  <button
                    type="button"
                    onClick={(event) => handleJjim(event, post.id)}
                    aria-label={isJjim ? '찜 취소' : '찜하기'}
                    title={isJjim ? '찜 취소' : '찜하기'}
                    className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-2xl shadow-md transition hover:scale-110"
                  >
                    <span className={isJjim ? 'text-pink-500' : 'text-gray-400'}>
                      {isJjim ? '♥' : '♡'}
                    </span>
                  </button>
                </div>
              )
            })}
            </div>
          </>
        )}
      </section>

      <section className="bg-pink-50 px-5 py-16 text-center">
        <p className="text-4xl">💗</p>
        <h2 className="mt-4 text-2xl font-black">
          나의 최애 굿즈, 새로운 주인을 만나다
        </h2>
        <p className="mt-3 text-sm text-gray-500">
          GOODS SWAP에서 즐거운 굿즈 교환을 시작해 보세요!
        </p>
      </section>
    </main>
  )
}

export default HomePage
