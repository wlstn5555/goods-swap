import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  fetchApplicationCountByPost,
  fetchMyApplications,
  createApplicationApi,
} from '../utils/applicationApi'
import { getMatchByPostId } from '../utils/matchStorage'
import { createNotification } from '../utils/notificationStorage'
import { isTradeCompleted, type TradePost } from '../utils/tradePostStorage'
import {
  fetchTradePost,
  deleteTradePost,
} from '../utils/tradePostApi'
import { getCurrentUser } from '../utils/authStorage'
import { submitReportApi } from '../utils/reportApi'
import { compressImageToDataUrl } from '../utils/imageCompress'
import { formatKstDate, formatKstDateTime } from '../utils/dateFormat'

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

const reportReasons = [
  '사기 의심 / 허위 매물',
  '가품 · 비공식 굿즈',
  '현금 거래 · 외부 연락처 유도',
  '욕설 · 비매너 · 도배/광고',
  '사진 도용',
  '기타',
]

type ShareNavigator = Navigator & {
  share?: (data: { title?: string; text?: string; url?: string }) => Promise<void>
}

function ShareIcon({ className }: { className?: string }) {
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
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.6 13.5 6.8 4" />
      <path d="m15.4 6.5-6.8 4" />
    </svg>
  )
}

// 클립보드 API를 먼저 쓰고, 막히면 hidden textarea로 복사한다.
async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // 아래 레거시 복사 방식으로 다시 시도한다.
  }

  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.top = '0'
    textarea.style.left = '0'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.focus()
    textarea.select()
    textarea.setSelectionRange(0, text.length)
    const succeeded = document.execCommand('copy')
    document.body.removeChild(textarea)
    return succeeded
  } catch {
    return false
  }
}

function ProductDetailPage() {
  const { productId } = useParams()
  const navigate = useNavigate()

  const currentUser = getCurrentUser()

  const [post, setPost] = useState<TradePost | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isDeleting, setIsDeleting] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [deleteSuccess, setDeleteSuccess] = useState(false)
  const deleteRedirectTimerRef = useRef<number | null>(null)

  const [showApplyMessage, setShowApplyMessage] = useState(false)
  const [applyMessage, setApplyMessage] = useState('')
  const [myItem, setMyItem] = useState('')
  const [myCondition, setMyCondition] = useState('새상품')
  const [activeImage, setActiveImage] = useState(0)
  const [applicationCount, setApplicationCount] = useState(0)
  const [applicationImages, setApplicationImages] = useState<string[]>([])

  const [showReportPanel, setShowReportPanel] = useState(false)
  const [reportReason, setReportReason] = useState('')
  const [reportDetail, setReportDetail] = useState('')
  const [isReporting, setIsReporting] = useState(false)

  const [shareToast, setShareToast] = useState(false)
  const shareToastTimerRef = useRef<number | null>(null)
  useEffect(() => {
    const loadPost = async () => {
      setIsLoading(true)

      try {
        if (!productId) {
          setPost(null)
          return
        }

        const data = await fetchTradePost(Number(productId))
        setPost(data)
      } catch (error) {
        console.error('게시글 상세 조회 실패:', error)
        setPost(null)
      } finally {
        setIsLoading(false)
      }
    }

    loadPost()
  }, [productId])

  useEffect(() => {
  if (!post) return

  // 게시글 응답에 실제 DB 신청 건수(applicationCount)가 있으면 그 값을 쓰므로
  // 없을 때만 공개 count API로 보완한다.
  if (typeof post.applicationCount === 'number') return

  const loadApplicationCount = async () => {
    try {
      const count = await fetchApplicationCountByPost(post.id)
      setApplicationCount(count)
    } catch (error) {
      console.error('교환 신청 개수 조회 실패:', error)
      setApplicationCount(0)
    }
  }

  loadApplicationCount()
}, [post])

  useEffect(() => {
    return () => {
      if (shareToastTimerRef.current !== null) {
        window.clearTimeout(shareToastTimerRef.current)
      }

      if (deleteRedirectTimerRef.current !== null) {
        window.clearTimeout(deleteRedirectTimerRef.current)
      }
    }
  }, [])

  const matched = post
    ? !!getMatchByPostId(post.id)
    : false

  // 게시글 응답의 실제 DB 신청 건수(applicationCount)를 우선 사용하고,
  // 응답에 없으면 공개 count API로 불러온 값을 사용한다.
  const displayApplicationCount =
    typeof post?.applicationCount === 'number'
      ? post.applicationCount
      : applicationCount

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <p className="font-bold text-[#D66A94]">
          게시글을 불러오는 중이에요... 🌸
        </p>
      </div>
    )
  }

  if (!post) {
    return (
      <div className="min-h-screen bg-white px-4 py-20 text-center">
        <p className="text-5xl">🔎</p>
        <h1 className="mt-5 text-xl font-bold text-[#1C1A1E]">
          게시글을 찾을 수 없어요.
        </h1>
        <p className="mt-2 text-sm text-gray-400">
          삭제되었거나 존재하지 않는 게시글입니다.
        </p>
        <Link
          to="/"
          className="mt-6 inline-block rounded-full bg-[#D66A94] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#C25C86]"
        >
          홈으로 돌아가기
        </Link>
      </div>
    )
  }

  const authorNickname =
    post.authorNickname ?? '굿즈 스왑 회원'

  const isMyPost =
    currentUser !== null &&
    Number(currentUser.id) === Number(post.userId)

  const isModerated =
    post.status === 'hidden' || post.status === 'deleted'

  // 교환 완료된 게시글 (서버의 tradeCompleted 기준)
  const isCompleted = isTradeCompleted(post)

  const showCopyToast = () => {
    setShareToast(true)

    if (shareToastTimerRef.current !== null) {
      window.clearTimeout(shareToastTimerRef.current)
    }

    shareToastTimerRef.current = window.setTimeout(() => {
      setShareToast(false)
      shareToastTimerRef.current = null
    }, 2000)
  }

  // 공유하기: 모바일은 네이티브 공유 시트, 지원하지 않으면 링크 복사
  const handleShare = async () => {
    const shareUrl = window.location.href
    const shareData = {
      title: post.title,
      text: `${post.title} · GOODS SWAP 1:1 굿즈 교환`,
      url: shareUrl,
    }
    const shareNavigator = navigator as ShareNavigator

    if (typeof shareNavigator.share === 'function') {
      try {
        await shareNavigator.share(shareData)
        return
      } catch (error) {
        // 사용자가 공유 시트를 닫은 경우는 조용히 무시한다.
        if (error instanceof Error && error.name === 'AbortError') return
      }
    }

    const copied = await copyTextToClipboard(shareUrl)

    if (copied) {
      showCopyToast()
    } else {
      alert('링크를 복사하지 못했어요. 주소창의 주소를 복사해 주세요.')
    }
  }

  const formatModeratedAt = (date: string) => formatKstDateTime(date)

  // 신고 패널 열기
  const handleOpenReport = () => {
    const user = getCurrentUser()

    if (!user) {
      alert('로그인 후 게시글을 신고할 수 있어요.')
      navigate('/login')
      return
    }

    if (isMyPost) {
      alert('본인이 작성한 게시글은 신고할 수 없어요.')
      return
    }

    setReportReason('')
    setReportDetail('')
    setShowReportPanel(true)
  }

  // 신고 접수
  const handleSubmitReport = async () => {
    if (!reportReason) {
      alert('신고 사유를 선택해 주세요.')
      return
    }

    if (isReporting) return

    try {
      setIsReporting(true)

      const result = await submitReportApi(
        post.id,
        reportReason,
        reportDetail.trim(),
      )

      alert(result.message || '신고가 접수되었습니다.')

      setShowReportPanel(false)
      setReportReason('')
      setReportDetail('')

      try {
        const refreshed = await fetchTradePost(post.id)
        setPost(refreshed)
      } catch (error) {
        console.error('게시글 상태 갱신 실패:', error)
        setPost({
          ...post,
          status: result.postStatus,
          reportCount: result.reportCount,
        })
      }
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : '신고 접수에 실패했어요. 다시 시도해 주세요.',
      )
    } finally {
      setIsReporting(false)
    }
  }

  // 내 게시글 삭제 (카드 안 인라인 2단계 확인 후 실행)
  const handleDelete = async () => {
    if (!isMyPost || isDeleting) return

    setDeleteError('')

    try {
      setIsDeleting(true)

      await deleteTradePost(post.id)

      setDeleteSuccess(true)
      deleteRedirectTimerRef.current = window.setTimeout(() => {
        navigate('/')
      }, 800)
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : '게시글 삭제에 실패했습니다.',
      )
      setIsDeleting(false)
    }
  }

  // 교환 신청 사진 선택
const handleApplicationImageChange = async (
  e: ChangeEvent<HTMLInputElement>,
) => {
  const files = Array.from(e.target.files ?? [])

  if (applicationImages.length + files.length > 5) {
    alert('교환 신청 사진은 최대 5장까지 등록할 수 있어요.')
    e.target.value = ''
    return
  }

  const validFiles = files.filter((file) => {
    if (!file.type.startsWith('image/')) {
      alert('이미지 파일만 등록할 수 있어요.')
      return false
    }

    if (file.size > 2 * 1024 * 1024) {
      alert('사진 한 장의 크기는 2MB 이하여야 해요.')
      return false
    }

    return true
  })

  try {
    const newImages = await Promise.all(
      validFiles.map((file) => compressImageToDataUrl(file)),
    )

    setApplicationImages((prev) => [...prev, ...newImages].slice(0, 5))
  } catch {
    alert('이미지를 불러오지 못했어요.')
  }

  e.target.value = ''
}

// 선택한 사진 삭제
const removeApplicationImage = (index: number) => {
  setApplicationImages((prev) =>
    prev.filter((_, i) => i !== index),
  )
}
  const handleApply = async () => {
  const user = getCurrentUser()

  if (!user) {
    alert('로그인 후 교환을 신청할 수 있어요.')
    navigate('/login')
    return
  }

  if (getMatchByPostId(post.id)) {
    alert('이미 교환 상대가 결정된 게시글이에요.')
    setShowApplyMessage(false)
    return
  }

  if (Number(user.id) === Number(post.userId)) {
    alert('내가 작성한 게시글에는 교환 신청할 수 없어요.')
    return
  }

  if (isModerated) {
    alert('신고 누적으로 숨김·삭제 처리된 게시글에는 교환을 신청할 수 없어요.')
    return
  }

  if (isCompleted) {
    alert('이미 교환이 완료된 게시글입니다.')
    setShowApplyMessage(false)
    return
  }

  if (!myItem.trim()) {
    alert('교환할 굿즈 이름을 입력해 주세요.')
    return
  }

  if (!applyMessage.trim()) {
    alert('작성자에게 전달할 메시지를 입력해 주세요.')
    return
  }

  try {
    await createApplicationApi(post.id, {
  item: myItem.trim(),
  condition: myCondition,
  message: applyMessage.trim(),
  images: applicationImages,
  })


    if (typeof post.userId === 'number') {
      createNotification({
        userId: post.userId,
        type: 'new_application',
        title: '새로운 교환 신청이 도착했어요!',
        message: `${user.nickname}님이 "${post.title}" 게시글에 신청했어요. 제안 굿즈: ${myItem.trim()}`,
        link: `/manage-applications/${post.id}`,
      })
    }

    setPost((prev) =>
      prev
        ? {
            ...prev,
            applicationCount:
              (prev.applicationCount ?? applicationCount) + 1,
          }
        : prev,
    )

    alert('교환 신청이 저장됐어요!')

    setShowApplyMessage(false)
    setApplyMessage('')
    setMyItem('')
    setMyCondition('새상품')
    setApplicationImages([])
  } catch (error) {
    alert(
      error instanceof Error
        ? error.message
        : '신청 저장에 실패했어요. 다시 시도해 주세요.',
    )
  }
}

  const handleOpenApplication = async () => {
    const user = getCurrentUser()

    if (!user) {
      alert('로그인 후 교환을 신청할 수 있어요.')
      navigate('/login')
      return
    }

    if (getMatchByPostId(post.id)) {
      alert('이미 교환 상대가 결정된 게시글이에요.')
      return
    }

    if (Number(user.id) === Number(post.userId)) {
      alert('내가 작성한 게시글이에요.')
      return
    }

    if (isModerated) {
      alert('신고 누적으로 숨김·삭제 처리된 게시글에는 교환을 신청할 수 없어요.')
      return
    }

    if (isCompleted) {
      alert('이미 교환이 완료된 게시글입니다.')
      return
    }

    try {
      const applications = await fetchMyApplications()

      const alreadyApplied = applications.some(
        (application) => Number(application.postId) === Number(post.id),
      )

      if (alreadyApplied) {
        alert('이미 신청한 게시글이에요.')
        return
      }

      setShowApplyMessage(true)
    } catch (error) {
      console.error('신청 내역 확인 실패:', error)
      alert('신청 내역을 확인하지 못했어요. 다시 시도해 주세요.')
    }
  }

  const tradeMethodNames: Record<string, string> = {
    delivery: '택배 거래',
    direct: '직거래',
    both: '모두 가능',
  }

  return (
    <div className="min-h-screen bg-white px-4 py-10 text-[#1C1A1E]">
      <div className="mx-auto max-w-5xl">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-[#D66A94]"
        >
          ← 목록으로 돌아가기
        </Link>

        {isModerated && (
          <div className="mb-6 rounded-2xl border border-[#E9C6D5] bg-[#FDF4F8] px-5 py-4">
            <p className="text-sm font-bold text-[#B8507A]">
              {post.status === 'deleted'
                ? '🚫 신고 누적으로 삭제 처리된 게시글이에요.'
                : '🙈 신고 누적으로 숨김 처리된 게시글이에요.'}
            </p>
            <p className="mt-1 whitespace-pre-wrap text-sm text-[#1C1A1E]">
              {post.moderationReason ??
                '운영정책에 따라 신고가 누적되어 노출이 제한되었어요.'}
            </p>
            {post.moderatedAt && (
              <p className="mt-1 text-xs text-gray-400">
                처리 시각: {formatModeratedAt(post.moderatedAt)}
              </p>
            )}
          </div>
        )}

        {isCompleted && (
          <div className="mb-6 rounded-2xl border border-gray-100 bg-white px-5 py-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#1C1A1E] px-3 py-1 text-xs font-bold text-white">
                교환 완료
              </span>
              <p className="text-sm font-bold text-[#1C1A1E]">
                교환 완료된 게시글이에요.
              </p>
            </div>
            <p className="mt-2 text-xs leading-5 text-gray-400">
              교환은 마무리됐지만 기록으로 계속 남아 있어요. 새 교환 신청은 받지 않아요.
            </p>
          </div>
        )}

        <div className="grid gap-8 md:grid-cols-2">
          <div>
            <div className="flex aspect-square items-center justify-center overflow-hidden rounded-3xl border border-gray-100 bg-[#FAF9FB]">
              {post.images.length > 0 ? (
                <img
                  src={post.images[activeImage]}
                  alt={post.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-8xl">🎁</span>
              )}
            </div>

            {post.images.length > 1 && (
              <div className="mt-3 flex gap-3 overflow-x-auto">
                {post.images.map((image, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setActiveImage(index)}
                    className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 ${
                      activeImage === index
                        ? 'border-[#D66A94]'
                        : 'border-gray-100'
                    }`}
                  >
                    <img
                      src={image}
                      alt={`굿즈 사진 ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-[#FCE8EF] px-3 py-1 text-xs font-semibold text-[#D66A94]">
                {categoryNames[post.category] ?? post.category}
              </span>
              <span className="text-xs text-gray-400">
                {formatKstDate(post.createdAt)}
              </span>
            </div>

            <h1 className="mt-4 text-3xl font-bold leading-snug text-[#1C1A1E]">
              {post.title}
            </h1>

            <div className="mt-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <span>👥</span>
                <span>교환 신청</span>
                <strong className="font-bold text-[#D66A94]">
                  {displayApplicationCount}명
                </strong>
              </div>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-gray-200 bg-white px-4 py-2 text-xs font-bold text-[#1C1A1E] transition hover:border-[#E9C6D5] hover:text-[#D66A94]"
              >
                <ShareIcon className="h-4 w-4" />
                공유하기
              </button>
            </div>

            {isCompleted ? (
              <div className="mt-4 rounded-xl bg-gray-100 px-4 py-3 text-sm font-semibold text-gray-500">
                ✅ 교환이 완료된 게시글이에요.
              </div>
            ) : matched && (
              <div className="mt-4 rounded-xl bg-gray-100 px-4 py-3 text-sm font-semibold text-gray-500">
                🔒 교환 상대가 결정되어 신청이 마감됐어요.
              </div>
            )}

            <div className="mt-5 rounded-2xl border border-gray-100 bg-[#FAF9FB] p-5">
              <p className="text-sm text-gray-400">
                교환 희망 굿즈
              </p>
              <p className="mt-2 text-lg font-bold text-[#D66A94]">
                🎁 {post.wanted}
              </p>
            </div>

            <div className="mt-5 space-y-4 rounded-2xl border border-gray-100 bg-white p-5">
              <div className="flex justify-between gap-4">
                <span className="text-sm text-gray-400">
                  상품 상태
                </span>
                <span className="text-sm font-semibold text-[#1C1A1E]">
                  {post.condition}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-sm text-gray-400">
                  거래 방식
                </span>
                <span className="text-sm font-semibold text-[#1C1A1E]">
                  {tradeMethodNames[post.tradeMethod] ?? post.tradeMethod}
                </span>
              </div>

              {post.shippingMethod && (
                <div className="flex justify-between gap-4">
                  <span className="text-sm text-gray-400">
                    배송 방법
                  </span>
                  <span className="text-sm font-semibold text-[#1C1A1E]">
                    {post.shippingMethod}
                  </span>
                </div>
              )}

              {post.location && (
                <div className="flex justify-between gap-4">
                  <span className="text-sm text-gray-400">
                    직거래 지역
                  </span>
                  <span className="text-sm font-semibold text-[#1C1A1E]">
                    {post.location}
                  </span>
                </div>
              )}
            </div>

            <div className="mt-5 rounded-2xl border border-gray-100 bg-white p-5">
              <p className="mb-4 text-xs font-bold text-gray-400">
                POSTED BY
              </p>

              {typeof post.userId === 'number' ? (
                <Link
                  to={`/shop/${post.userId}`}
                  className="group flex items-center gap-4"
                >
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#FCE8EF] text-2xl transition group-hover:bg-[#F9DCE8]">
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

                  <div className="min-w-0">
                    <p className="font-bold text-[#1C1A1E] transition group-hover:text-[#D66A94]">
                      {authorNickname}
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      GOODS SWAP 회원
                    </p>
                    <p className="mt-1 text-xs font-bold text-[#D66A94]">
                      교환터 구경하기 →
                    </p>
                  </div>

                  {isMyPost && (
                    <span className="ml-auto shrink-0 rounded-full bg-[#FDF4F8] px-3 py-1 text-xs font-bold text-[#D66A94]">
                      내 게시글
                    </span>
                  )}
                </Link>
              ) : (
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#FCE8EF] text-2xl">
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

                  <div className="min-w-0">
                    <p className="font-bold text-[#1C1A1E]">
                      {authorNickname}
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      GOODS SWAP 회원
                    </p>
                  </div>

                  {isMyPost && (
                    <span className="ml-auto shrink-0 rounded-full bg-[#FDF4F8] px-3 py-1 text-xs font-bold text-[#D66A94]">
                      내 게시글
                    </span>
                  )}
                </div>
              )}

              {/* 내 게시글에만 수정·삭제 버튼 표시 */}
              {isMyPost && (
                showDeleteConfirm ? (
                  <div className="mt-5 rounded-2xl border border-[#F3DCE6] bg-[#FDF4F8] p-4">
                    <p className="text-sm font-bold text-[#1C1A1E]">
                      정말 이 게시글을 삭제할까요?
                    </p>
                    <p className="mt-1 text-xs leading-5 text-gray-500">
                      삭제한 게시글은 복구할 수 없어요.
                    </p>

                    {deleteError && (
                      <p
                        role="alert"
                        className="mt-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-xs font-semibold leading-5 text-red-500"
                      >
                        {deleteError}
                      </p>
                    )}

                    {deleteSuccess ? (
                      <p
                        role="status"
                        className="mt-3 rounded-2xl border border-[#F3DCE6] bg-white px-4 py-3 text-xs font-semibold leading-5 text-[#D66A94]"
                      >
                        게시글이 삭제됐어요! 홈으로 이동할게요.
                      </p>
                    ) : (
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setShowDeleteConfirm(false)
                            setDeleteError('')
                          }}
                          disabled={isDeleting}
                          className="flex-1 rounded-full border border-gray-200 bg-white py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-[#FAF9FB] disabled:opacity-50"
                        >
                          취소
                        </button>

                        <button
                          type="button"
                          onClick={handleDelete}
                          disabled={isDeleting}
                          className="flex-1 rounded-full bg-[#D66A94] py-2.5 text-sm font-bold text-white transition hover:bg-[#C25C86] disabled:cursor-not-allowed disabled:bg-gray-300"
                        >
                          {isDeleting ? '삭제 중...' : '네, 삭제할게요'}
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="mt-5 flex gap-3">
                    <button
                      type="button"
                      onClick={() => navigate(`/edit/${post.id}`)}
                      className="flex-1 rounded-full border border-[#E9C6D5] py-3 text-sm font-bold text-[#D66A94] transition hover:bg-[#FDF4F8]"
                    >
                      게시글 수정
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError('')
                        setDeleteSuccess(false)
                        setShowDeleteConfirm(true)
                      }}
                      className="flex-1 rounded-xl bg-gray-100 py-3 text-sm font-bold text-gray-500 transition hover:bg-gray-200"
                    >
                      게시글 삭제
                    </button>
                  </div>
                )
              )}
            </div>
          </div>
        </div>

        <section className="mt-8 rounded-3xl border border-gray-100 bg-white p-6">
          <h2 className="text-lg font-bold text-[#1C1A1E]">
            상세 설명
          </h2>
          <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-gray-600">
            {post.description || '등록된 상세 설명이 없습니다.'}
          </p>
        </section>

        <section className="mt-8 rounded-3xl border border-gray-100 bg-white p-6">
          <h2 className="text-lg font-bold text-[#1C1A1E]">
            이 굿즈와 교환하고 싶으신가요?
          </h2>

          <p className="mt-2 text-sm leading-6 text-gray-500">
            교환할 굿즈와 메시지를 작성해 신청해 주세요.
            게시글 작성자가 여러 신청자 중 한 명을 직접 선택합니다.
          </p>

          {isMyPost ? (
            <div className="mt-5 rounded-xl border border-[#F3DCE6] bg-[#FDF4F8] p-4 text-center text-sm font-semibold text-[#B8507A]">
              내가 작성한 게시글입니다. 신청자를 관리해 보세요.
              <Link
                to={`/manage-applications/${post.id}`}
                className="mt-3 block font-bold underline"
              >
                신청자 관리하기 →
              </Link>
            </div>
          ) : isModerated ? (
            <div className="mt-5 rounded-xl bg-gray-100 p-4 text-center text-sm font-semibold text-gray-500">
              신고 누적으로 숨김·삭제 처리된 게시글에는 교환을 신청할 수 없어요.
            </div>
          ) : isCompleted ? (
            <div className="mt-5 rounded-xl bg-gray-100 p-4 text-center text-sm font-semibold text-gray-500">
              교환이 완료된 게시글이라 새 교환 신청을 받지 않아요.
            </div>
          ) : matched ? (
            <div className="mt-5 rounded-xl bg-gray-100 p-4 text-center text-sm font-semibold text-gray-500">
              이 게시글은 교환 상대가 결정되어 신청이 마감됐어요.
            </div>
          ) : !showApplyMessage ? (
            <button
              type="button"
              onClick={handleOpenApplication}
              className="mt-5 w-full rounded-full bg-[#D66A94] py-4 font-bold text-white transition hover:bg-[#C25C86]"
            >
              교환 신청하기
            </button>
          ) : (
            <div className="mt-5">
              <label className="mb-2 block text-sm font-semibold text-[#1C1A1E]">
                내가 교환할 굿즈
              </label>

              <input
                value={myItem}
                onChange={(e) => setMyItem(e.target.value)}
                placeholder="예: 우사기 마스코트 인형"
                className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-[#1C1A1E] outline-none placeholder:text-gray-400 focus:border-[#D66A94]"
              />

              <label className="mb-2 mt-4 block text-sm font-semibold text-[#1C1A1E]">
                내 굿즈 상태
              </label>

              <select
                value={myCondition}
                onChange={(e) => setMyCondition(e.target.value)}
                className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-[#1C1A1E] outline-none placeholder:text-gray-400 focus:border-[#D66A94]"
              >
                <option>새상품</option>
                <option>개봉 미사용</option>
                <option>사용감 있음</option>
              </select>
              <label className="mb-2 mt-4 block text-sm font-semibold text-[#1C1A1E]">
                교환할 굿즈 사진 (최대 5장)
              </label>

              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleApplicationImageChange}
                disabled={applicationImages.length >= 5}
                className="w-full rounded-xl border border-gray-200 p-3 text-sm"
              />

              <div className="mt-3 grid grid-cols-3 gap-3">
                {applicationImages.map((image, index) => (
                  <div key={index} className="relative aspect-square">
                    <img
                      src={image}
                      alt={`교환 제안 사진 ${index + 1}`}
                      className="h-full w-full rounded-xl object-cover"
                    />

                    <button
                      type="button"
                      onClick={() => removeApplicationImage(index)}
                      className="absolute right-1 top-1 rounded-full bg-black/60 px-2 py-1 text-xs text-white"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>

              <p className="mt-2 text-xs text-gray-400">
                사진은 한 장당 2MB 이하로 등록할 수 있어요.
              </p>
              <label className="mb-2 mt-4 block text-sm font-semibold text-[#1C1A1E]">
                신청 메시지
              </label>

              <textarea
                value={applyMessage}
                onChange={(e) => setApplyMessage(e.target.value)}
                placeholder="교환하고 싶은 이유와 거래 관련 내용을 작성해 주세요."
                rows={4}
                className="w-full resize-none rounded-2xl border border-gray-200 bg-white px-4 py-3 text-[#1C1A1E] outline-none placeholder:text-gray-400 focus:border-[#D66A94]"
              />

              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowApplyMessage(false)}
                  className="flex-1 rounded-full border border-gray-200 bg-white py-3 text-sm font-semibold text-gray-600 transition hover:bg-[#FAF9FB]"
                >
                  취소
                </button>

                <button
                  type="button"
                  onClick={handleApply}
                  className="flex-1 rounded-full bg-[#D66A94] py-3 text-sm font-semibold text-white transition hover:bg-[#C25C86]"
                >
                  신청하기
                </button>
              </div>
            </div>
          )}
        </section>

        {!isMyPost && (
          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={handleOpenReport}
              className="rounded-full border border-gray-200 bg-white px-5 py-2 text-xs font-semibold text-gray-400 transition hover:border-[#E9C6D5] hover:text-[#D66A94]"
            >
              🚩 이 게시글 신고하기
            </button>
          </div>
        )}
      </div>

      {showReportPanel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#1C1A1E]">
                게시글 신고하기
              </h2>

              <button
                type="button"
                onClick={() => setShowReportPanel(false)}
                className="text-xl text-gray-300 hover:text-gray-500"
                aria-label="신고 창 닫기"
              >
                ✕
              </button>
            </div>

            <p className="mt-2 text-xs leading-5 text-gray-400">
              허위 신고는 운영정책에 따라 제재될 수 있어요.
              신고는 게시글당 1회만 접수됩니다.
            </p>

            <label className="mb-2 mt-5 block text-sm font-semibold text-[#1C1A1E]">
              신고 사유
            </label>

            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#1C1A1E] outline-none focus:border-[#D66A94]"
            >
              <option value="">신고 사유를 선택해 주세요</option>
              {reportReasons.map((reason) => (
                <option key={reason} value={reason}>
                  {reason}
                </option>
              ))}
            </select>

            <label className="mb-2 mt-4 block text-sm font-semibold text-[#1C1A1E]">
              상세 내용 (선택)
            </label>

            <textarea
              value={reportDetail}
              onChange={(e) => setReportDetail(e.target.value)}
              placeholder="신고 사유를 구체적으로 작성해 주세요."
              rows={4}
              className="w-full resize-none rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#1C1A1E] outline-none placeholder:text-gray-400 focus:border-[#D66A94]"
            />

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setShowReportPanel(false)}
                className="flex-1 rounded-full border border-gray-200 bg-white py-3 text-sm font-semibold text-gray-600 transition hover:bg-[#FAF9FB]"
              >
                취소
              </button>

              <button
                type="button"
                onClick={handleSubmitReport}
                disabled={isReporting}
                className="flex-1 rounded-full bg-[#D66A94] py-3 text-sm font-semibold text-white transition hover:bg-[#C25C86] disabled:opacity-50"
              >
                {isReporting ? '접수 중...' : '신고 접수'}
              </button>
            </div>
          </div>
        </div>
      )}

      {shareToast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4"
        >
          <span className="rounded-full bg-[#1C1A1E] px-5 py-2.5 text-xs font-semibold text-white shadow-lg">
            링크가 복사됐어요!
          </span>
        </div>
      )}
    </div>
  )
}

export default ProductDetailPage
