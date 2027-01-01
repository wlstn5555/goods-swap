
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  createTradePost,
  fetchTradePost,
  updateTradePost,
} from '../utils/tradePostApi'
import { getCurrentUser } from '../utils/authStorage'
import { compressImageToDataUrl } from '../utils/imageCompress'
import type { TradePost } from '../utils/tradePostStorage'

const CATEGORY_KEYS = ['chiikawa', 'idol', 'kuji', 'anime']

// 예전 한글 카테고리로 저장된 게시글도 수정 화면에서 영문 키로 정규화한다.
const LEGACY_CATEGORY_MAP: Record<string, string> = {
  치이카와: 'chiikawa',
  아이돌: 'idol',
  쿠지: 'kuji',
  애니: 'anime',
  애니메이션: 'anime',
}

function normalizeCategory(value?: string | null): string {
  const raw = (value ?? '').trim()
  if (!raw) return 'chiikawa'

  const lower = raw.toLowerCase()

  if (CATEGORY_KEYS.includes(lower)) return lower

  return LEGACY_CATEGORY_MAP[raw] ?? LEGACY_CATEGORY_MAP[lower] ?? 'chiikawa'
}

function CreateTradePostPage() {
  const navigate = useNavigate()
  const { postId } = useParams()

  const isEditMode = Boolean(postId)
  const parsedPostId = Number(postId)

  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('chiikawa')
  const [condition, setCondition] = useState('새상품')
  const [wanted, setWanted] = useState('')
  const [description, setDescription] = useState('')
  const [tradeMethod, setTradeMethod] = useState('delivery')
  const [shippingMethod, setShippingMethod] = useState('택배')
  const [location, setLocation] = useState('')
  const [images, setImages] = useState<string[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isLoading, setIsLoading] = useState(isEditMode)
  const [errorMessage, setErrorMessage] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const [loadFailed, setLoadFailed] = useState(false)
  const redirectTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current)
      }
    }
  }, [])

  // 수정 모드일 때 기존 게시글 불러오기
  useEffect(() => {
    if (!isEditMode) return

    const currentUser = getCurrentUser()

    if (!currentUser) {
      navigate('/login')
      return
    }

    const loadPost = async () => {
      if (!Number.isInteger(parsedPostId) || parsedPostId <= 0) {
        setErrorMessage('잘못된 게시글 주소예요. 홈에서 다시 들어와 주세요.')
        setLoadFailed(true)
        setIsLoading(false)
        return
      }

      try {
        const post = await fetchTradePost(parsedPostId)

        // 본인이 작성한 게시글인지 확인
        if (Number(post.userId) !== Number(currentUser.id)) {
          setErrorMessage('본인이 작성한 게시글만 수정할 수 있어요.')
          setLoadFailed(true)
          return
        }

        setTitle(post.title)
        setCategory(normalizeCategory(post.category))
        setCondition(post.condition)
        setWanted(post.wanted)
        setDescription(post.description)
        setTradeMethod(post.tradeMethod)
        setShippingMethod(post.shippingMethod || '택배')
        setLocation(post.location || '')
        setImages(post.images || [])
      } catch (error) {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : '게시글을 불러오지 못했어요.',
        )
        setLoadFailed(true)
      } finally {
        setIsLoading(false)
      }
    }

    loadPost()
  }, [isEditMode, parsedPostId, navigate])

  const handleImageChange = async (
    e: ChangeEvent<HTMLInputElement>,
  ) => {
    const files = Array.from(e.target.files ?? [])

    setErrorMessage('')
    setStatusMessage('')

    if (images.length + files.length > 3) {
      setErrorMessage('사진은 최대 3장까지 등록할 수 있어요.')
      e.target.value = ''
      return
    }

    try {
      const newImages = await Promise.all(
        files.map((file) => compressImageToDataUrl(file)),
      )

      setImages((prev) => [...prev, ...newImages])
    } catch {
      setErrorMessage('이미지를 불러오지 못했어요. 다른 사진으로 다시 시도해 주세요.')
    }

    e.target.value = ''
  }

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (isSubmitting) return

    setErrorMessage('')
    setStatusMessage('')

    const currentUser = getCurrentUser()

    if (!currentUser) {
      navigate('/login')
      return
    }

    if (images.length === 0) {
      setErrorMessage('교환할 굿즈 사진을 한 장 이상 등록해 주세요.')
      return
    }

    if (!title.trim() || !wanted.trim()) {
      setErrorMessage('굿즈 이름과 원하는 교환 굿즈를 입력해 주세요.')
      return
    }

    if (tradeMethod !== 'delivery' && !location.trim()) {
      setErrorMessage('직거래 희망 지역을 입력해 주세요.')
      return
    }

    const postData: TradePost = {
      id: isEditMode ? parsedPostId : 0,
      userId: currentUser.id,
      authorNickname: currentUser.nickname,
      title: title.trim(),
      category,
      condition,
      wanted: wanted.trim(),
      description: description.trim(),
      tradeMethod,
      shippingMethod: tradeMethod !== 'direct' ? shippingMethod : null,
      location: tradeMethod !== 'delivery' ? location.trim() : null,
      images,
      createdAt: new Date().toISOString(),
    }

    try {
      setIsSubmitting(true)

      if (isEditMode) {
        await updateTradePost(parsedPostId, postData)
        setStatusMessage('게시글이 수정됐어요! 상세 페이지로 이동할게요.')
        redirectTimerRef.current = window.setTimeout(() => {
          navigate(`/product/${parsedPostId}`)
        }, 700)
      } else {
        await createTradePost(postData)
        setStatusMessage('교환 게시글이 등록됐어요! 홈으로 이동할게요.')
        redirectTimerRef.current = window.setTimeout(() => {
          navigate('/')
        }, 700)
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : '저장에 실패했어요. 사진 용량을 줄이고 다시 시도해 주세요.',
      )
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-gray-500">
        게시글 정보를 불러오는 중...
      </div>
    )
  }

  if (loadFailed) {
    return (
      <div className="min-h-screen bg-white px-4 py-20 text-center text-[#1C1A1E]">
        <p className="text-5xl">🔎</p>
        <h1 className="mt-5 text-xl font-bold">
          게시글을 수정할 수 없어요.
        </h1>
        <p
          role="alert"
          className="mx-auto mt-4 max-w-md rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold leading-6 text-red-500"
        >
          {errorMessage || '게시글을 불러오지 못했어요.'}
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="mt-6 rounded-full bg-[#D66A94] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#C25C86]"
        >
          홈으로 돌아가기
        </button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white px-4 py-10 text-[#1C1A1E]">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8">
          <p className="mb-2 text-xs font-bold tracking-[0.18em] text-[#D66A94] sm:text-sm">
            GOODS SWAP
          </p>
          <h1 className="text-3xl font-bold text-[#1C1A1E]">
            {isEditMode ? '교환 게시글 수정' : '교환 게시글 작성'}
          </h1>
          <p className="mt-3 text-sm text-gray-500">
            {isEditMode
              ? '게시글 내용을 수정해 주세요.'
              : '내가 가진 굿즈를 소개하고 원하는 교환 굿즈를 알려주세요.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {errorMessage && (
            <p
              role="alert"
              className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold leading-6 text-red-500"
            >
              {errorMessage}
            </p>
          )}

          {statusMessage && (
            <p
              role="status"
              className="rounded-2xl border border-[#F3DCE6] bg-[#FDF4F8] px-4 py-3 text-sm font-semibold leading-6 text-[#D66A94]"
            >
              {statusMessage}
            </p>
          )}

          <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
            <h2 className="mb-2 text-lg font-bold text-[#1C1A1E]">
              굿즈 사진
            </h2>
            <p className="mb-4 text-sm text-gray-400">
              교환할 굿즈 사진을 등록해 주세요. 최대 3장
            </p>

            <div className="flex flex-wrap gap-3">
              {images.map((image, index) => (
                <div
                  key={index}
                  className="relative h-28 w-28 overflow-hidden rounded-2xl border border-gray-100 bg-[#FAF9FB]"
                >
                  <img
                    src={image}
                    alt={`굿즈 사진 ${index + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-1 text-xs text-white"
                  >
                    삭제
                  </button>
                </div>
              ))}

              {images.length < 3 && (
                <label className="flex h-28 w-28 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-200 bg-[#FAF9FB] text-gray-400 transition hover:border-[#E9C6D5] hover:text-[#D66A94]">
                  <span className="text-3xl">＋</span>
                  <span className="mt-1 text-xs">사진 추가</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          </section>

          <section className="space-y-5 rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-[#1C1A1E]">
              내가 가진 굿즈
            </h2>

            <div>
              <label className="mb-2 block text-sm font-semibold text-[#1C1A1E]">
                굿즈 이름 *
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="예: 치이카와 하치와레 마스코트"
                required
                className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-[#1C1A1E] outline-none placeholder:text-gray-400 focus:border-[#D66A94]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-[#1C1A1E]">
                카테고리 *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-[#1C1A1E] outline-none placeholder:text-gray-400 focus:border-[#D66A94]"
              >
                <option value="chiikawa">치이카와</option>
                <option value="idol">아이돌</option>
                <option value="kuji">쿠지</option>
                <option value="anime">애니</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-[#1C1A1E]">
                굿즈 상태 *
              </label>
              <div className="flex flex-wrap gap-2">
                {['새상품', '개봉 미사용', '사용감 있음'].map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setCondition(item)}
                    className={`rounded-full px-4 py-2 text-sm transition ${
                      condition === item
                        ? 'bg-[#D66A94] font-semibold text-white'
                        : 'bg-gray-100 text-gray-500 hover:bg-[#FDF4F8] hover:text-[#D66A94]'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="space-y-4 rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-[#1C1A1E]">
              원하는 교환 굿즈
            </h2>

            <div>
              <label className="mb-2 block text-sm font-semibold text-[#1C1A1E]">
                교환 희망 굿즈 *
              </label>
              <input
                value={wanted}
                onChange={(e) => setWanted(e.target.value)}
                placeholder="예: 치이카와 우사기 인형"
                required
                className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-[#1C1A1E] outline-none placeholder:text-gray-400 focus:border-[#D66A94]"
              />
            </div>

            <p className="text-xs text-gray-400">
              여러 종류의 굿즈를 원한다면 상세 설명에 함께 적어주세요.
            </p>
          </section>

          <section className="space-y-5 rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-[#1C1A1E]">
              거래 조건
            </h2>

            <div>
              <label className="mb-3 block text-sm font-semibold text-[#1C1A1E]">
                거래 방식 *
              </label>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: 'delivery', label: '택배 거래' },
                  { value: 'direct', label: '직거래' },
                  { value: 'both', label: '모두 가능' },
                ].map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setTradeMethod(item.value)}
                    className={`rounded-xl border px-2 py-3 text-sm transition ${
                      tradeMethod === item.value
                        ? 'border-[#D66A94] bg-[#FDF4F8] font-semibold text-[#D66A94]'
                        : 'border-gray-200 text-gray-500 hover:border-[#E9C6D5] hover:text-[#D66A94]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {tradeMethod !== 'direct' && (
              <div>
                <label className="mb-2 block text-sm font-semibold text-[#1C1A1E]">
                  선호 배송 방법
                </label>
                <select
                  value={shippingMethod}
                  onChange={(e) => setShippingMethod(e.target.value)}
                  className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-[#1C1A1E] outline-none placeholder:text-gray-400 focus:border-[#D66A94]"
                >
                  <option>택배</option>
                  <option>반값 택배</option>
                  <option>준등기</option>
                  <option>등기 우편</option>
                  <option>협의 가능</option>
                </select>
              </div>
            )}

            {tradeMethod !== 'delivery' && (
              <div>
                <label className="mb-2 block text-sm font-semibold text-[#1C1A1E]">
                  직거래 희망 지역 *
                </label>
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="예: 서울 홍대입구역 주변"
                  required
                  className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-[#1C1A1E] outline-none placeholder:text-gray-400 focus:border-[#D66A94]"
                />
                <p className="mt-2 text-xs text-gray-400">
                  상세 주소가 아닌 대략적인 지역만 입력해 주세요.
                </p>
              </div>
            )}
          </section>

          <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-bold text-[#1C1A1E]">
              상세 설명
            </h2>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="굿즈의 상태, 교환 시 참고할 사항 등을 자유롭게 작성해 주세요."
              rows={5}
              className="w-full resize-none rounded-2xl border border-gray-200 bg-white px-4 py-3 text-[#1C1A1E] outline-none placeholder:text-gray-400 focus:border-[#D66A94]"
            />
          </section>

          {errorMessage && (
            <p className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-center text-xs font-semibold leading-5 text-red-500">
              {errorMessage}
            </p>
          )}

          {statusMessage && (
            <p className="rounded-2xl border border-[#F3DCE6] bg-[#FDF4F8] px-4 py-3 text-center text-xs font-semibold leading-5 text-[#D66A94]">
              {statusMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-full bg-[#D66A94] py-4 font-bold text-white shadow-sm transition hover:bg-[#C25C86] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting
              ? isEditMode
                ? '수정 중...'
                : '등록 중...'
              : isEditMode
                ? '수정 내용 저장하기'
                : '교환 게시글 등록하기'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default CreateTradePostPage
