import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { fetchApplicationForChat } from '../utils/applicationApi'
import { fetchTradePost } from '../utils/tradePostApi'
import {
  cancelMatchApi,
  fetchMatchByApplication,
  type MatchWithOpenChat,
} from '../utils/matchApi'

import type { TradeApplication } from '../utils/applicationStorage'
import type { TradePost } from '../utils/tradePostStorage'

import { getCurrentUser } from '../utils/authStorage'
import { sanitizeOpenChatUrl } from '../utils/openChatUrl'
import {
  formatKstDateTime,
  toServerTimestamp,
} from '../utils/dateFormat'

import {
  completeMatchApi,
  fetchMyReviewStatusApi,
  submitReviewApi,
  type TradeReview,
} from '../utils/shopApi'

// 글 작성자의 매칭 취소 버튼이 열리는 시간 (매칭 시각으로부터 1시간)
const MATCH_CANCEL_DELAY_MS = 60 * 60 * 1000

function ProfileImage({
  image,
  nickname,
}: {
  image?: string | null
  nickname: string
}) {
  if (image) {
    return (
      <img
        src={image}
        alt={`${nickname} 프로필`}
        className="h-9 w-9 shrink-0 rounded-full border border-gray-100 object-cover"
      />
    )
  }

  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FCE8EF] text-lg">
      🌸
    </div>
  )
}

function ChatPage() {
  const { chatId } = useParams()
  const navigate = useNavigate()

  const applicationId = Number(chatId)
  const currentUser = getCurrentUser()
  const currentUserId = currentUser?.id

  const [matchedApplication, setMatchedApplication] =
    useState<TradeApplication | null>(null)

  const [post, setPost] = useState<TradePost | null>(null)
  const [loading, setLoading] = useState(true)
  const [accessError, setAccessError] = useState(false)

  const [otherUserId, setOtherUserId] = useState<number | undefined>()

  const [match, setMatch] = useState<MatchWithOpenChat | null>(null)
  const [dealPanelOpen, setDealPanelOpen] = useState(true)

  const [isCompleting, setIsCompleting] = useState(false)
  const [completeConfirmOpen, setCompleteConfirmOpen] = useState(false)
  const [completeMessage, setCompleteMessage] = useState('')
  const [completeError, setCompleteError] = useState('')

  const [now, setNow] = useState(() => Date.now())
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false)
  const [isCancelling, setIsCancelling] = useState(false)
  const [cancelMessage, setCancelMessage] = useState('')
  const [cancelError, setCancelError] = useState('')

  const [reviewStatus, setReviewStatus] = useState<{
    matchId: number
    review: TradeReview | null
  } | null>(null)
  const [reviewModalOpen, setReviewModalOpen] = useState(false)
  const [reviewRating, setReviewRating] = useState(0)
  const [reviewContent, setReviewContent] = useState('')
  const [isSubmittingReview, setIsSubmittingReview] = useState(false)
  const [reviewMessage, setReviewMessage] = useState('')
  const [reviewError, setReviewError] = useState('')

  const isOwner =
    !!currentUser &&
    !!post &&
    post.userId === currentUser.id

  const isApplicant =
    !!currentUser &&
    !!matchedApplication &&
    matchedApplication.userId === currentUser.id

  const canAccess =
    !!currentUser &&
    !!matchedApplication &&
    !!post &&
    (isOwner || isApplicant)

  const otherNickname = isOwner
    ? matchedApplication?.nickname ?? '교환 상대'
    : post?.authorNickname ?? '교환 상대'

  // 서버가 users 테이블의 최신 값으로 채워 내려준 상대방 프로필 사진
  // (내가 게시글 작성자면 신청자, 신청자면 게시글 작성자)
  const otherProfileImage = isOwner
    ? matchedApplication?.profileImage ?? null
    : post?.authorProfileImage ?? null

  // 당사자에게만 내려오는 카카오톡 오픈채팅 링크 (표시 전 형식 검증)
  const myOpenChatUrl = sanitizeOpenChatUrl(match?.myOpenChatUrl)
  const partnerOpenChatUrl = sanitizeOpenChatUrl(
    match?.partnerOpenChatUrl,
  )

  // 거래 상태 (기존 데이터는 status가 null일 수 있어 'matched'로 처리)
  // 취소된 매칭은 새 신청자와 다시 매칭되면 match 정보가 없을 수 있어
  // 신청 상태(cancelled)도 함께 확인한다.
  const applicationCancelled = matchedApplication?.status === 'cancelled'
  const matchStatus = applicationCancelled
    ? 'cancelled'
    : match?.status ?? 'matched'
  const isCompleted = matchStatus === 'completed'
  const isCancelled = matchStatus === 'cancelled'

  const matchId = match?.id

  // 글 작성자가 매칭을 취소할 수 있는 시점 (매칭 시각 + 1시간)
  const matchCreatedAt = toServerTimestamp(match?.createdAt)
  const cancelAvailableAt = matchCreatedAt + MATCH_CANCEL_DELAY_MS
  const canCancelMatch =
    isOwner && matchStatus === 'matched' && matchCreatedAt > 0
  const cancelRemainingMs = Math.max(0, cancelAvailableAt - now)
  const isCancelAvailable = canCancelMatch && cancelRemainingMs === 0
  const cancelRemainingMinutes = Math.max(
    1,
    Math.ceil(cancelRemainingMs / 60000),
  )

  const myReview =
    reviewStatus && matchId !== undefined && reviewStatus.matchId === matchId
      ? reviewStatus.review
      : null

  const isReviewChecked =
    isCompleted &&
    matchId !== undefined &&
    reviewStatus?.matchId === matchId

  // 교환 완료를 누른 쪽
  // 한쪽만 누르면 owner_done / applicant_done, 양쪽 모두 누르면 completed
  const myCompleted =
    matchStatus === 'completed' ||
    (isOwner
      ? matchStatus === 'owner_done'
      : matchStatus === 'applicant_done')

  const partnerCompleted =
    matchStatus === 'completed' ||
    (isOwner
      ? matchStatus === 'applicant_done'
      : matchStatus === 'owner_done')

  // DB에서 교환 연결 정보 불러오기
  useEffect(() => {
    const loadChatRoom = async () => {
      if (!currentUserId) return

      if (!Number.isInteger(applicationId) || applicationId <= 0) {
        setAccessError(true)
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        setAccessError(false)

        const application =
          await fetchApplicationForChat(applicationId)

        const postId = Number(application.postId)

        const [postData, matchData] = await Promise.all([
          fetchTradePost(postId),
          fetchMatchByApplication(applicationId),
        ])

        const owner = postData.userId === currentUserId
        const applicant = application.userId === currentUserId

        if (!owner && !applicant) {
          throw new Error('교환 연결 접근 권한이 없습니다.')
        }

        // 취소된 매칭은 글 작성자가 다른 신청자를 다시 수락하면
        // match 정보가 없을 수 있으므로 취소 안내 화면을 위해 그대로 진행한다.
        const isCancelledApplication = application.status === 'cancelled'

        if (
          !isCancelledApplication &&
          (application.status !== 'accepted' ||
            !matchData ||
            Number(matchData.applicationId) !== applicationId)
        ) {
          throw new Error('매칭 정보를 확인할 수 없습니다.')
        }

        setMatchedApplication(application)
        setPost(postData)
        setMatch(matchData)

        setOtherUserId(
          owner
            ? application.userId
            : postData.userId,
        )
      } catch (error) {
        console.error('교환 연결 조회 실패:', error)
        setAccessError(true)
      } finally {
        setLoading(false)
      }
    }

    loadChatRoom()
  }, [applicationId, currentUserId])

  // 로그인 확인
  useEffect(() => {
    if (!currentUserId) {
      alert('로그인이 필요한 서비스입니다.')
      navigate('/login')
    }
  }, [currentUserId, navigate])

  // 거래 완료 후 내 후기 작성 여부 확인
  useEffect(() => {
    if (!isCompleted || matchId === undefined || !currentUserId) {
      return
    }

    let cancelled = false

    const checkMyReview = async () => {
      try {
        const status = await fetchMyReviewStatusApi(matchId)

        if (!cancelled) {
          setReviewStatus({ matchId, review: status.review ?? null })
        }
      } catch (error) {
        console.error('후기 작성 여부 확인 실패:', error)

        if (!cancelled) {
          setReviewStatus({ matchId, review: null })
        }
      }
    }

    checkMyReview()

    return () => {
      cancelled = true
    }
  }, [matchId, isCompleted, currentUserId])

  // 상대방이 교환 완료를 누르면 자동으로 완료 카드·후기 버튼이 뜨도록
  // 10초 간격 폴링 + 탭 focus/visibilitychange 시 즉시 재조회 (완료되면 즉시 중단)
  useEffect(() => {
    if (
      !currentUserId ||
      matchId === undefined ||
      isCompleted ||
      isCancelled
    )
      return

    let cancelled = false
    let isFetching = false

    const refreshMatch = async () => {
      if (cancelled || isFetching) return

      isFetching = true

      try {
        const latest = await fetchMatchByApplication(applicationId)

        if (
          cancelled ||
          !latest ||
          Number(latest.applicationId) !== applicationId
        ) {
          return
        }

        if (
          latest.status === 'completed' ||
          latest.status === 'cancelled'
        ) {
          setCompleteConfirmOpen(false)
          setCompleteMessage('')
        }

        setMatch((previous) =>
          previous ? { ...previous, ...latest } : previous,
        )
      } catch (error) {
        console.error('매칭 상태 재조회 실패:', error)
      } finally {
        isFetching = false
      }
    }

    const intervalId = window.setInterval(refreshMatch, 10000)

    const handleFocus = () => {
      refreshMatch()
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshMatch()
      }
    }

    window.addEventListener('focus', handleFocus)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      cancelled = true
      window.clearInterval(intervalId)
      window.removeEventListener('focus', handleFocus)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [applicationId, currentUserId, matchId, isCompleted, isCancelled])

  // 매칭 취소 버튼이 열릴 때까지 남은 시간을 1초마다 갱신
  // (버튼이 열리면 타이머를 멈춘다)
  useEffect(() => {
    if (!canCancelMatch || isCancelAvailable) return

    const intervalId = window.setInterval(() => {
      setNow(Date.now())
    }, 1000)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [canCancelMatch, isCancelAvailable])

  // 매칭 취소 처리 (글 작성자 전용, 매칭 후 1시간 경과 후)
  const handleCancelMatch = async () => {
    if (!match || isCancelling || isCancelled || !isOwner) return

    try {
      setIsCancelling(true)
      setCancelError('')

      const updated = await cancelMatchApi(match.id)

      setMatch((previous) =>
        previous ? { ...previous, ...updated } : previous,
      )
      setMatchedApplication((previous) =>
        previous ? { ...previous, status: 'cancelled' } : previous,
      )
      setCancelConfirmOpen(false)
      setCancelMessage(
        '매칭이 취소됐어요. 신청 관리에서 다른 신청자를 수락할 수 있어요.',
      )
    } catch (error) {
      setCancelError(
        error instanceof Error
          ? error.message
          : '매칭 취소에 실패했어요. 다시 시도해 주세요.',
      )
    } finally {
      setIsCancelling(false)
    }
  }

  // 교환 완료 처리 (한쪽이 먼저 누르면 완료 대기, 양쪽 모두 누르면 거래 완료)
  const handleCompleteMatch = async () => {
    if (!match || isCompleting || isCompleted || myCompleted) return

    try {
      setIsCompleting(true)
      setCompleteError('')

      const updated = await completeMatchApi(match.id)
      setMatch((previous) =>
        previous ? { ...previous, ...updated } : previous,
      )
      setCompleteConfirmOpen(false)
      setCompleteMessage(
        updated.status === 'completed'
          ? '거래가 완료됐어요! 🎉 이제 한 줄 후기를 작성할 수 있어요.'
          : '교환 완료를 눌렀어요! 상대방이 누르면 거래가 완료돼요. ⏳',
      )
    } catch (error) {
      setCompleteError(
        error instanceof Error
          ? error.message
          : '교환 완료 처리에 실패했어요. 다시 시도해 주세요.',
      )
    } finally {
      setIsCompleting(false)
    }
  }

  // 후기 작성 모달 열기
  const handleOpenReviewModal = () => {
    if (!isCompleted || myReview) return

    setReviewError('')
    setReviewRating(0)
    setReviewContent('')
    setReviewModalOpen(true)
  }

  // 후기 등록
  const handleSubmitReview = async () => {
    if (!match || isSubmittingReview) return

    if (reviewRating < 1 || reviewRating > 5) {
      setReviewError('별점을 1점에서 5점 사이로 선택해 주세요.')
      return
    }

    if (!reviewContent.trim()) {
      setReviewError('후기 내용을 입력해 주세요.')
      return
    }

    try {
      setIsSubmittingReview(true)
      setReviewError('')

      const review = await submitReviewApi(match.id, {
        rating: reviewRating,
        content: reviewContent.trim(),
      })

      setReviewStatus({ matchId: match.id, review })
      setReviewModalOpen(false)
      setReviewMessage('교환 후기가 등록됐어요. 감사합니다! 💌')
    } catch (error) {
      setReviewError(
        error instanceof Error
          ? error.message
          : '후기 등록에 실패했어요. 다시 시도해 주세요.',
      )
    } finally {
      setIsSubmittingReview(false)
    }
  }

  if (!currentUser) return null

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-sm text-gray-400">
        교환 연결 정보를 불러오는 중이에요...
      </div>
    )
  }

  if (accessError || !canAccess || !matchedApplication || !post) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-5 py-10 text-center">
        <p className="text-5xl">💬</p>

        <h2 className="mt-5 text-xl font-black text-[#1C1A1E]">
          교환 연결을 열 수 없어요.
        </h2>

        <p className="mt-2 text-sm text-gray-400">
          매칭 정보와 접근 권한을 확인해 주세요.
        </p>

        <Link
          to="/chats"
          className="mt-6 rounded-full bg-[#D66A94] px-7 py-3 font-bold text-white transition hover:bg-[#C25C86]"
        >
          채팅 목록으로
        </Link>
      </div>
    )
  }

  return (
    <div className="flex min-h-[70vh] flex-col bg-white text-[#1C1A1E]">
      <header className="sticky top-0 z-10 border-b border-gray-100 bg-white px-4 py-4">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <Link to="/chats" className="text-xl text-gray-500">
            ←
          </Link>

          <ProfileImage
            image={otherProfileImage}
            nickname={otherNickname ?? '교환 상대'}
          />

          <div className="min-w-0 flex-1">
            <h1 className="truncate font-bold text-[#1C1A1E]">
              {otherNickname}
            </h1>

            <p className="text-[11px] font-bold tracking-[0.14em] text-[#D66A94]">
              GOODS SWAP 교환 연결
            </p>
          </div>

          <span
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
              isCancelled
                ? 'bg-gray-100 text-gray-500'
                : isCompleted
                  ? 'bg-purple-50 text-purple-500'
                  : 'bg-green-50 text-green-600'
            }`}
          >
            {isCancelled
              ? '매칭 취소됨'
              : isCompleted
                ? '거래 완료 🎉'
                : '1:1 매칭됨'}
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-3 py-5 sm:px-4">
        <section className="mb-5 rounded-2xl border border-gray-100 bg-white p-4 sm:p-5">
          <p className="text-xs text-gray-400">
            매칭된 교환 신청 정보
          </p>

          <h2 className="mt-3 font-bold text-[#1C1A1E]">
            🎁 {matchedApplication.item}
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            상품 상태: {matchedApplication.condition}
          </p>

          <div className="mt-4 rounded-xl border border-[#F3DCE6] bg-[#FDF4F8] p-4">
            <p className="text-xs font-semibold text-[#D66A94]">
              신청자가 남긴 메시지
            </p>

            <p className="mt-2 text-sm leading-6 text-gray-600">
              {matchedApplication.message}
            </p>
          </div>

          <p className="mt-3 text-right text-xs text-gray-400">
            신청일:{' '}
            {formatKstDateTime(
              matchedApplication.date ?? matchedApplication.createdAt,
            )}
          </p>
        </section>

        {isCancelled ? (
          <section className="mb-5 rounded-2xl border border-gray-100 bg-[#FAF9FB] p-5 text-center sm:p-6">
            <p className="text-4xl">💔</p>

            <h2 className="mt-3 text-lg font-bold text-[#1C1A1E]">
              취소된 매칭이에요
            </h2>

            <p className="mt-2 break-keep text-sm leading-6 text-gray-500">
              {isOwner
                ? '매칭 후 1시간 동안 연결이 확인되지 않아 이 매칭을 취소했어요. 신청 관리에서 다른 신청자를 수락할 수 있어요.'
                : '매칭 후 1시간 동안 연결이 확인되지 않아 글 작성자가 매칭을 취소했어요. 아쉽지만 다른 굿즈를 찾아 교환을 신청해 보세요.'}
            </p>

            {cancelMessage && (
              <p
                role="status"
                className="mt-4 rounded-2xl border border-[#F3DCE6] bg-white px-4 py-3 text-xs font-semibold leading-5 text-[#B8507A]"
              >
                {cancelMessage}
              </p>
            )}

            {isOwner ? (
              <Link
                to={`/manage-applications/${post.id}`}
                className="mt-5 inline-block rounded-full bg-[#D66A94] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#C25C86]"
              >
                신청 관리에서 다른 신청자 수락하기 →
              </Link>
            ) : (
              <Link
                to="/"
                className="mt-5 inline-block rounded-full border border-[#E9C6D5] bg-white px-6 py-3 text-sm font-bold text-[#D66A94] transition hover:bg-[#FDF4F8]"
              >
                다른 굿즈 둘러보기 →
              </Link>
            )}
          </section>
        ) : (
          <>
        <section className="mb-5 rounded-2xl border border-gray-100 bg-[#FAF9FB] p-4 sm:p-5">
          {isOwner ? (
            <>
              <div className="flex items-center gap-2">
                <span className="text-lg">💬</span>

                <div>
                  <p className="text-sm font-bold text-[#1C1A1E]">
                    카카오톡 오픈채팅 연결
                  </p>

                  <p className="mt-0.5 text-xs text-gray-500">
                    신청인이 글 작성자인 내 오픈채팅방으로 들어와요.
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-2xl border border-[#F3DCE6] bg-white p-4 text-center">
                <p className="text-sm font-bold text-[#1C1A1E]">
                  신청인 {otherNickname}님이 내 오픈채팅방으로 들어올
                  예정이에요!
                </p>

                <p className="mt-1 text-xs leading-5 text-gray-500">
                  알림을 켜 두고 기다려 주세요. 신청인이 들어오면
                  오픈채팅방에서 배송 · 일정을 조율할 수 있어요.
                </p>
              </div>

              {myOpenChatUrl ? (
                <>
                  <a
                    href={myOpenChatUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border border-[#D66A94] bg-white px-5 py-3 text-sm font-bold text-[#D66A94] transition hover:bg-[#FDF4F8]"
                  >
                    <span className="text-base">💬</span>
                    내 오픈채팅방 열어 두기
                  </a>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-100 bg-white px-4 py-3">
                    <p className="text-xs font-semibold text-gray-500">
                      ✅ 내 오픈채팅 링크가 {otherNickname}님에게
                      공유되고 있어요.
                    </p>

                    <Link
                      to="/mypage"
                      className="text-xs font-bold text-[#D66A94] hover:underline"
                    >
                      링크 변경 →
                    </Link>
                  </div>
                </>
              ) : (
                <div className="mt-4 rounded-2xl border border-dashed border-[#E9C6D5] bg-white p-4 text-center">
                  <p className="text-sm font-bold text-[#D66A94]">
                    신청인님이 들어올 수 있게 내 오픈채팅 링크를 등록해
                    주세요!
                  </p>

                  <p className="mt-1 text-xs leading-5 text-gray-400">
                    링크를 등록하면 신청인에게만 내 오픈채팅방이 열려요.
                  </p>

                  <Link
                    to="/mypage"
                    className="mt-3 inline-block rounded-full bg-[#D66A94] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#C25C86]"
                  >
                    마이페이지에서 등록하기 →
                  </Link>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="flex items-center gap-2">
                <span className="text-lg">💬</span>

                <div>
                  <p className="text-sm font-bold text-[#1C1A1E]">
                    글 작성자 {otherNickname}님의 오픈채팅으로
                    들어가기
                  </p>

                  <p className="mt-0.5 text-xs text-gray-500">
                    글 올린 분의 오픈채팅방으로 들어가서 배송/일정을
                    조율해 주세요!
                  </p>
                </div>
              </div>

              {partnerOpenChatUrl ? (
                <>
                  <a
                    href={partnerOpenChatUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FEE500] px-5 py-4 text-base font-black text-[#3C1E1E] shadow-sm transition hover:brightness-95"
                  >
                    <span className="text-xl">💬</span>
                    카카오톡 오픈채팅 열기
                  </a>

                  <p className="mt-2 text-center text-xs text-gray-400">
                    새 창에서 {otherNickname}님의 카카오톡
                    오픈채팅방으로 연결돼요.
                  </p>
                </>
              ) : (
                <div className="mt-4 rounded-2xl border border-dashed border-gray-200 bg-white p-4 text-center">
                  <p className="text-sm font-semibold text-[#1C1A1E]">
                    아직 글 작성자가 오픈채팅 링크를 등록하지 않았어요.
                    잠시 후 다시 확인해 주세요.
                  </p>

                  <p className="mt-1 text-xs leading-5 text-gray-400">
                    {otherNickname}님이 마이페이지에서 링크를 등록하면 이
                    화면에 자동으로 표시돼요.
                  </p>
                </div>
              )}

              <div className="mt-4 rounded-xl border border-gray-100 bg-white p-4">
                {myOpenChatUrl ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-gray-500">
                      ✅ 내 오픈채팅 링크가 {otherNickname}님에게
                      공유되고 있어요.
                    </p>

                    <Link
                      to="/mypage"
                      className="text-xs font-bold text-[#D66A94] hover:underline"
                    >
                      링크 변경 →
                    </Link>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-gray-500">
                      아직 내 오픈채팅 링크를 등록하지 않았어요.
                    </p>

                    <Link
                      to="/mypage"
                      className="rounded-full bg-[#FCE8EF] px-4 py-2 text-xs font-bold text-[#D66A94] transition hover:bg-[#F9DCE8]"
                    >
                      내 링크 등록하러 가기 →
                    </Link>
                  </div>
                )}
              </div>
            </>
          )}

          <p className="mt-4 rounded-xl border border-[#F3DCE6] bg-[#FDF4F8] px-4 py-3 text-xs leading-5 text-[#B8507A]">
            GOODS SWAP은 대화 내용과 개인정보(이름·연락처·주소)를 저장하지
            않아요. 매칭 확정 후 카카오톡 오픈채팅에서 안전하게 교환을
            진행해 주세요!
          </p>
        </section>

        <section className="mb-5 rounded-2xl border border-gray-100 bg-white p-4 sm:p-5">
          <button
            type="button"
            onClick={() => setDealPanelOpen((prev) => !prev)}
            className="flex w-full items-center justify-between text-left"
          >
            <div className="flex items-center gap-2">
              <span className="text-lg">📦</span>

              <div>
                <p className="text-sm font-bold text-[#1C1A1E]">
                  교환 완료 · 한 줄 후기
                </p>
                <p className="mt-0.5 text-xs text-gray-400">
                  {isCompleted
                    ? '거래가 완료된 교환이에요.'
                    : '서로 물건을 받았다면 교환 완료를 눌러 주세요.'}
                </p>
              </div>
            </div>

            <span className="ml-3 shrink-0 text-xs text-gray-400">
              {dealPanelOpen ? '접기 ▲' : '펼치기 ▼'}
            </span>
          </button>

          {dealPanelOpen && (
            <div className="mt-5 space-y-4">
              <div className="rounded-2xl border border-gray-100 bg-[#FAF9FB] p-4">
                <p className="text-xs leading-5 text-gray-600">
                  오픈채팅에서 배송 방법과 택배 인증 사진을 편하게 주고받은 뒤,
                  서로 물건을 받으면 아래 ‘교환 완료’ 버튼을 눌러 주세요.
                </p>
              </div>

              {completeError && (
                <p
                  role="alert"
                  className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-xs font-semibold leading-5 text-red-500"
                >
                  {completeError}
                </p>
              )}

              {completeMessage && (isCompleted || !myCompleted) && (
                <p
                  role="status"
                  className="rounded-2xl border border-[#F3DCE6] bg-[#FDF4F8] px-4 py-3 text-xs font-semibold leading-5 text-[#B8507A]"
                >
                  {completeMessage}
                </p>
              )}

              {isCompleted ? (
                <div className="rounded-2xl bg-purple-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-purple-500">
                        🎉 거래 완료 · 한 줄 후기 작성
                      </p>
                      {match?.completedAt && (
                        <p className="mt-1 text-xs text-gray-400">
                          완료 시각: {formatKstDateTime(match.completedAt)}
                        </p>
                      )}
                    </div>

                    {typeof otherUserId === 'number' && (
                      <Link
                        to={`/shop/${otherUserId}`}
                        className="rounded-full border border-[#E9C6D5] bg-white px-4 py-2 text-xs font-bold text-[#D66A94] transition hover:bg-[#FDF4F8]"
                      >
                        {otherNickname}님 교환터 →
                      </Link>
                    )}
                  </div>

                  {reviewMessage && (
                    <p
                      role="status"
                      className="mt-3 rounded-xl border border-[#E9C6D5] bg-white px-4 py-3 text-xs font-semibold leading-5 text-[#B8507A]"
                    >
                      {reviewMessage}
                    </p>
                  )}

                  <div className="mt-4 rounded-xl border border-gray-100 bg-white p-4">
                    {myReview ? (
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-bold text-[#1C1A1E]">
                            ✅ 후기 작성 완료
                          </p>
                          <span className="text-sm tracking-tight">
                            <span className="text-[#D66A94]">
                              {'★'.repeat(myReview.rating)}
                            </span>
                            <span className="text-[#E9C6D5]">
                              {'★'.repeat(5 - myReview.rating)}
                            </span>
                          </span>
                        </div>

                        <p className="mt-2 whitespace-pre-wrap break-words text-sm text-gray-600">
                          {myReview.content}
                        </p>
                      </div>
                    ) : (
                      <>
                        <p className="text-sm font-semibold text-[#1C1A1E]">
                          {otherNickname}님과의 교환은 어떠셨나요?
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                          별점과 한 줄 후기로 따뜻한 마음을 전해 주세요.
                        </p>

                        <button
                          type="button"
                          onClick={handleOpenReviewModal}
                          disabled={!isReviewChecked}
                          className="mt-3 w-full rounded-full bg-[#D66A94] py-2.5 text-sm font-bold text-white transition hover:bg-[#C25C86] disabled:cursor-not-allowed disabled:bg-gray-300"
                        >
                          {isReviewChecked
                            ? '한 줄 후기 작성 💌'
                            : '확인 중...'}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ) : myCompleted ? (
                <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-4 text-center">
                  <p className="text-sm font-bold text-[#D66A94]">
                    ⏳ 완료 대기 중
                  </p>
                  <p className="mt-1 text-xs leading-5 text-gray-400">
                    교환 완료를 눌렀어요. {otherNickname}님이 교환 완료를
                    누르면 거래가 완료되고 한 줄 후기를 작성할 수 있어요.
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-[#F3DCE6] bg-[#FDF4F8] p-4">
                  <p className="text-xs leading-5 text-gray-500">
                    {partnerCompleted
                      ? `${otherNickname}님이 교환 완료를 눌렀어요. 물건을 받았다면 교환 완료를 눌러 주세요.`
                      : '양쪽 모두 교환 완료를 누르면 거래가 완료되고 서로 한 줄 후기를 남길 수 있어요.'}
                  </p>

                  {completeConfirmOpen ? (
                    <div className="mt-3 rounded-xl border border-[#F3DCE6] bg-white p-4">
                      <p className="text-sm font-bold text-[#1C1A1E]">
                        교환 완료를 누르시겠어요?
                      </p>
                      <p className="mt-1 text-xs leading-5 text-gray-500">
                        양쪽 모두 누르면 거래가 완료돼요.
                      </p>

                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => setCompleteConfirmOpen(false)}
                          disabled={isCompleting}
                          className="flex-1 rounded-full border border-gray-200 bg-white py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-[#FAF9FB] disabled:opacity-50"
                        >
                          취소
                        </button>

                        <button
                          type="button"
                          onClick={handleCompleteMatch}
                          disabled={isCompleting}
                          className="flex-1 rounded-full bg-[#D66A94] py-2.5 text-sm font-bold text-white transition hover:bg-[#C25C86] disabled:cursor-not-allowed disabled:bg-gray-300"
                        >
                          {isCompleting ? '처리 중...' : '네, 완료할게요'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setCompleteError('')
                        setCompleteMessage('')
                        setCompleteConfirmOpen(true)
                      }}
                      disabled={isCompleting}
                      className="mt-3 w-full rounded-full bg-[#D66A94] py-3 text-sm font-bold text-white transition hover:bg-[#C25C86] disabled:cursor-not-allowed disabled:bg-gray-300"
                    >
                      {isCompleting ? '처리 중...' : '교환 완료'}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </section>

        {isOwner && matchStatus === 'matched' && matchCreatedAt > 0 && (
          <section className="mb-5 rounded-2xl border border-gray-100 bg-white p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <span className="text-lg">⏱️</span>

              <div>
                <p className="text-sm font-bold text-[#1C1A1E]">
                  매칭 취소 · 다른 신청자 받기
                </p>

                <p className="mt-0.5 text-xs leading-5 text-gray-500">
                  매칭 후 1시간 동안 연결이 확인되지 않으면 다른 신청자를
                  받을 수 있어요.
                </p>
              </div>
            </div>

            {cancelError && (
              <p
                role="alert"
                className="mt-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-xs font-semibold leading-5 text-red-500"
              >
                {cancelError}
              </p>
            )}

            {!isCancelAvailable ? (
              <p className="mt-4 rounded-xl border border-gray-100 bg-[#FAF9FB] px-4 py-3 text-xs leading-5 text-gray-500">
                ⏳ {cancelRemainingMinutes}분 후 ‘매칭 취소(다른 신청자
                받기)’ 버튼이 열려요.
              </p>
            ) : cancelConfirmOpen ? (
              <div className="mt-4 rounded-2xl border border-[#F3DCE6] bg-[#FDF4F8] p-4">
                <p className="text-sm font-bold text-[#1C1A1E]">
                  정말 취소할까요?
                </p>

                <p className="mt-1 text-xs leading-5 text-gray-500">
                  취소하면 다른 신청자를 수락할 수 있어요.
                </p>

                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCancelConfirmOpen(false)
                      setCancelError('')
                    }}
                    disabled={isCancelling}
                    className="flex-1 rounded-full border border-gray-200 bg-white py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-[#FAF9FB] disabled:opacity-50"
                  >
                    유지
                  </button>

                  <button
                    type="button"
                    onClick={handleCancelMatch}
                    disabled={isCancelling}
                    className="flex-1 rounded-full bg-[#D66A94] py-2.5 text-sm font-bold text-white transition hover:bg-[#C25C86] disabled:cursor-not-allowed disabled:bg-gray-300"
                  >
                    {isCancelling ? '취소 중...' : '네, 취소할게요'}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setCancelError('')
                  setCancelConfirmOpen(true)
                }}
                disabled={isCancelling}
                className="mt-4 w-full rounded-full border border-[#D66A94] bg-white py-3 text-sm font-bold text-[#D66A94] transition hover:bg-[#FDF4F8] disabled:cursor-not-allowed disabled:opacity-50"
              >
                매칭 취소 (다른 신청자 받기)
              </button>
            )}
          </section>
        )}
          </>
        )}
      </main>

      {reviewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#1C1A1E]">
                {otherNickname}님에게 교환 후기 남기기
              </h2>

              <button
                type="button"
                onClick={() => setReviewModalOpen(false)}
                className="text-xl text-gray-300 hover:text-gray-500"
                aria-label="후기 작성 창 닫기"
              >
                ✕
              </button>
            </div>

            <p className="mt-2 text-xs leading-5 text-gray-400">
              후기는 이 거래에 한 번만 작성할 수 있어요.
            </p>

            <p className="mb-2 mt-5 text-sm font-semibold text-gray-700">
              별점
            </p>

            <div className="flex items-center justify-center gap-2">
              {[1, 2, 3, 4, 5].map((score) => (
                <button
                  key={score}
                  type="button"
                  onClick={() => {
                    setReviewRating(score)
                    setReviewError('')
                  }}
                  aria-label={`별점 ${score}점`}
                  className={`text-4xl transition hover:scale-110 ${
                    score <= reviewRating
                      ? 'text-[#D66A94]'
                      : 'text-[#E9C6D5]'
                  }`}
                >
                  ★
                </button>
              ))}
            </div>

            {reviewRating > 0 && (
              <p className="mt-2 text-center text-xs font-bold text-[#D66A94]">
                {
                  [
                    '아쉬워요',
                    '그저 그래요',
                    '괜찮아요',
                    '좋아요',
                    '최고예요!',
                  ][reviewRating - 1]
                }{' '}
                ({reviewRating}점)
              </p>
            )}

            <p className="mb-2 mt-5 text-sm font-semibold text-gray-700">
              한 줄 후기
            </p>

            <textarea
              value={reviewContent}
              onChange={(event) => {
                setReviewContent(event.target.value)
                setReviewError('')
              }}
              placeholder="교환 경험을 짧고 따뜻하게 남겨 주세요."
              rows={3}
              maxLength={500}
              className="w-full resize-none rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#1C1A1E] outline-none placeholder:text-gray-400 focus:border-[#D66A94]"
            />

            <p className="mt-1 text-right text-[10px] text-gray-300">
              {reviewContent.length} / 500자
            </p>

            {reviewError && (
              <p
                role="alert"
                className="mt-3 rounded-xl border border-red-100 bg-red-50 px-4 py-2.5 text-xs font-semibold leading-5 text-red-500"
              >
                {reviewError}
              </p>
            )}

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setReviewModalOpen(false)}
                className="flex-1 rounded-full border border-gray-200 bg-white py-3 text-sm font-semibold text-gray-600 transition hover:bg-[#FAF9FB]"
              >
                취소
              </button>

              <button
                type="button"
                onClick={handleSubmitReview}
                disabled={isSubmittingReview}
                className="flex-1 rounded-full bg-[#D66A94] py-3 text-sm font-semibold text-white transition hover:bg-[#C25C86] disabled:opacity-50"
              >
                {isSubmittingReview ? '등록 중...' : '후기 등록'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ChatPage
