
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { fetchApplicationForChat } from '../utils/applicationApi'
import { fetchTradePost } from '../utils/tradePostApi'
import { fetchMatchByPost, type TradeMatch } from '../utils/matchApi'

import type { TradeApplication } from '../utils/applicationStorage'
import type { TradePost } from '../utils/tradePostStorage'

import { getCurrentUser, getUserById } from '../utils/authStorage'

import {
  fetchChatMessagesApi,
  sendChatMessageApi,
  markChatReadApi,
  type ChatMessage,
} from '../utils/chatApi'

import { createNotification } from '../utils/notificationStorage'

import {
  completeMatchApi,
  fetchMyReviewStatusApi,
  submitReviewApi,
  updateTrackingApi,
  type TradeReview,
} from '../utils/shopApi'

function ChatPage() {
  const { chatId } = useParams()
  const navigate = useNavigate()

  const applicationId = Number(chatId)
  const currentUser = getCurrentUser()

  const [matchedApplication, setMatchedApplication] =
    useState<TradeApplication | null>(null)

  const [post, setPost] = useState<TradePost | null>(null)
  const [loading, setLoading] = useState(true)
  const [accessError, setAccessError] = useState(false)

  const [message, setMessage] = useState('')

  const [messages, setMessages] = useState<ChatMessage[]>([])

  const [isSending, setIsSending] = useState(false)

  const [otherUserId, setOtherUserId] = useState<number | undefined>()

  const [match, setMatch] = useState<TradeMatch | null>(null)
  const [dealPanelOpen, setDealPanelOpen] = useState(true)

  const [trackingCarrier, setTrackingCarrier] = useState('')
  const [trackingNumber, setTrackingNumber] = useState('')
  const [isSavingTracking, setIsSavingTracking] = useState(false)

  const [isCompleting, setIsCompleting] = useState(false)

  const [myReview, setMyReview] = useState<TradeReview | null>(null)
  const [isReviewChecked, setIsReviewChecked] = useState(false)
  const [reviewModalOpen, setReviewModalOpen] = useState(false)
  const [reviewRating, setReviewRating] = useState(0)
  const [reviewContent, setReviewContent] = useState('')
  const [isSubmittingReview, setIsSubmittingReview] = useState(false)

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
    ? matchedApplication?.nickname
    : post?.authorNickname ?? '교환 상대'

  const otherUser =
    typeof otherUserId === 'number'
      ? getUserById(otherUserId)
      : null

  // 거래 상태 (기존 데이터는 status가 null일 수 있어 'matched'로 처리)
  const matchStatus = match?.status ?? 'matched'
  const isCompleted = matchStatus === 'completed'

  // 내 쪽 / 상대방 운송장 정보
  const myTrackingCarrier = isOwner
    ? match?.ownerTrackingCarrier ?? ''
    : match?.applicantTrackingCarrier ?? ''

  const myTrackingNumber = isOwner
    ? match?.ownerTrackingNumber ?? ''
    : match?.applicantTrackingNumber ?? ''

  const otherTrackingCarrier = isOwner
    ? match?.applicantTrackingCarrier ?? ''
    : match?.ownerTrackingCarrier ?? ''

  const otherTrackingNumber = isOwner
    ? match?.applicantTrackingNumber ?? ''
    : match?.ownerTrackingNumber ?? ''

  // DB에서 채팅방 정보 불러오기
  useEffect(() => {
    const loadChatRoom = async () => {
      if (!currentUser) return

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
          fetchMatchByPost(postId),
        ])

        if (
          application.status !== 'accepted' ||
          !matchData ||
          Number(matchData.applicationId) !== applicationId
        ) {
          throw new Error('매칭 정보를 확인할 수 없습니다.')
        }

        const owner = postData.userId === currentUser.id
        const applicant = application.userId === currentUser.id

        if (!owner && !applicant) {
          throw new Error('채팅방 접근 권한이 없습니다.')
        }

        setMatchedApplication(application)
        setPost(postData)
        setMatch(matchData)

        setOtherUserId(
          owner
            ? application.userId
            : postData.userId,
        )

        const chatMessages = await fetchChatMessagesApi(applicationId)
        setMessages(chatMessages)
      } catch (error) {
        console.error('채팅방 조회 실패:', error)
        setAccessError(true)
      } finally {
        setLoading(false)
      }
    }

    loadChatRoom()
  }, [applicationId, currentUser?.id])

  // 로그인 확인
  useEffect(() => {
    if (!currentUser) {
      alert('로그인이 필요한 서비스입니다.')
      navigate('/login')
    }
  }, [currentUser?.id, navigate])

  const lastMessageId =
    messages.length > 0 ? messages[messages.length - 1].id : 0

  // 채팅 읽음 처리
  useEffect(() => {
    if (!currentUser || !canAccess) return

    markChatReadApi(applicationId).catch((error) => {
      console.error('채팅 읽음 처리 실패:', error)
    })
  }, [currentUser?.id, applicationId, canAccess, lastMessageId])

  // 새 메시지 갱신 (5초 간격 폴링)
  useEffect(() => {
    if (!currentUser || !canAccess) return

    let cancelled = false

    const refreshMessages = async () => {
      try {
        const latestMessages = await fetchChatMessagesApi(applicationId)

        if (!cancelled) {
          setMessages(latestMessages)
        }
      } catch (error) {
        console.error('채팅 메시지 갱신 실패:', error)
      }
    }

    const intervalId = window.setInterval(refreshMessages, 5000)

    return () => {
      cancelled = true
      window.clearInterval(intervalId)
    }
  }, [applicationId, currentUser?.id, canAccess])

  // 메시지 전송
  const handleSend = async () => {
    const content = message.trim()

    if (!content) return

    if (!canAccess || !currentUser || !matchedApplication) {
      alert('채팅 권한이 없습니다.')
      return
    }

    if (isSending) return

    try {
      setIsSending(true)

      const newMessage = await sendChatMessageApi(applicationId, content)

      setMessage('')
      setMessages((previous) =>
        previous.some((item) => item.id === newMessage.id)
          ? previous
          : [...previous, newMessage],
      )

      if (typeof otherUserId === 'number') {
        createNotification({
          userId: otherUserId,
          type: 'new_message',
          title: '💬 새로운 메시지가 도착했어요!',
          message: `${currentUser.nickname}님이 메시지를 보냈어요: ${newMessage.content}`,
          link: `/chat/${applicationId}`,
        })
      }
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : '메시지 전송에 실패했어요. 다시 시도해 주세요.',
      )
    } finally {
      setIsSending(false)
    }
  }

  // 내 운송장 입력값을 저장된 운송장 정보로 채워 넣기
  useEffect(() => {
    if (!match) return

    setTrackingCarrier(myTrackingCarrier)
    setTrackingNumber(myTrackingNumber)
  }, [match?.id, myTrackingCarrier, myTrackingNumber])

  // 거래 완료 후 내 후기 작성 여부 확인
  useEffect(() => {
    if (!isCompleted || !match || !currentUser) {
      return
    }

    let cancelled = false

    const checkMyReview = async () => {
      try {
        const status = await fetchMyReviewStatusApi(match.id)

        if (!cancelled) {
          setMyReview(status.review ?? null)
        }
      } catch (error) {
        console.error('후기 작성 여부 확인 실패:', error)
      } finally {
        if (!cancelled) {
          setIsReviewChecked(true)
        }
      }
    }

    setIsReviewChecked(false)
    checkMyReview()

    return () => {
      cancelled = true
    }
  }, [match?.id, isCompleted, currentUser?.id])

  // 운송장 정보 저장/수정
  const handleSaveTracking = async () => {
    if (!match || isSavingTracking) return

    const carrier = trackingCarrier.trim()
    const trackingNumberValue = trackingNumber.trim()

    if (!carrier || !trackingNumberValue) {
      alert('택배사와 운송장 번호를 모두 입력해 주세요.')
      return
    }

    try {
      setIsSavingTracking(true)

      const updated = await updateTrackingApi(match.id, {
        carrier,
        trackingNumber: trackingNumberValue,
      })

      setMatch(updated)
      alert('운송장 정보가 저장됐어요. 📦')
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : '운송장 정보 저장에 실패했어요. 다시 시도해 주세요.',
      )
    } finally {
      setIsSavingTracking(false)
    }
  }

  // 거래 완료 처리
  const handleCompleteMatch = async () => {
    if (!match || isCompleting || isCompleted) return

    const confirmed = window.confirm(
      '거래를 완료 처리하시겠어요?\n완료 후에는 상대방에게 교환 후기를 작성할 수 있어요.',
    )

    if (!confirmed) return

    try {
      setIsCompleting(true)

      const updated = await completeMatchApi(match.id)
      setMatch(updated)
      alert('거래 완료 처리됐어요! 🎉')
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : '거래 완료 처리에 실패했어요. 다시 시도해 주세요.',
      )
    } finally {
      setIsCompleting(false)
    }
  }

  // 후기 작성 모달 열기
  const handleOpenReviewModal = () => {
    if (!isCompleted) {
      alert('거래가 완료된 후에 후기를 작성할 수 있어요.')
      return
    }

    if (myReview) return

    setReviewRating(0)
    setReviewContent('')
    setReviewModalOpen(true)
  }

  // 후기 등록
  const handleSubmitReview = async () => {
    if (!match || isSubmittingReview) return

    if (reviewRating < 1 || reviewRating > 5) {
      alert('별점을 1점에서 5점 사이로 선택해 주세요.')
      return
    }

    if (!reviewContent.trim()) {
      alert('후기 내용을 입력해 주세요.')
      return
    }

    try {
      setIsSubmittingReview(true)

      const review = await submitReviewApi(match.id, {
        rating: reviewRating,
        content: reviewContent.trim(),
      })

      setMyReview(review)
      setReviewModalOpen(false)
      alert('교환 후기가 등록됐어요. 감사합니다! 💌')
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : '후기 등록에 실패했어요. 다시 시도해 주세요.',
      )
    } finally {
      setIsSubmittingReview(false)
    }
  }

  const getTime = (date: string) => {
    return new Date(date).toLocaleTimeString('ko-KR', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const formatDateTime = (date?: string | null) => {
    if (!date) return ''

    const parsed = new Date(date)

    if (Number.isNaN(parsed.getTime())) {
      return date
    }

    return parsed.toLocaleString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const ProfileImage = ({
    image,
    nickname,
  }: {
    image?: string | null
    nickname: string
  }) => {
    if (image) {
      return (
        <img
          src={image}
          alt={`${nickname} 프로필`}
          className="h-9 w-9 shrink-0 rounded-full border border-pink-100 object-cover"
        />
      )
    }

    return (
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-pink-100 text-lg">
        🌸
      </div>
    )
  }

  if (!currentUser) return null

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-sm text-gray-400">
        채팅방을 불러오는 중이에요...
      </div>
    )
  }

  if (accessError || !canAccess || !matchedApplication || !post) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-5 py-10 text-center">
        <p className="text-5xl">💬</p>

        <h2 className="mt-5 text-xl font-black text-[#51434A]">
          채팅방을 열 수 없어요.
        </h2>

        <p className="mt-2 text-sm text-gray-400">
          채팅방 접근 권한이나 매칭 정보를 확인해 주세요.
        </p>

        <Link
          to="/chats"
          className="mt-6 rounded-full bg-[#E78BAE] px-7 py-3 font-bold text-white"
        >
          채팅 목록으로
        </Link>
      </div>
    )
  }

  return (
    <div className="flex min-h-[70vh] flex-col bg-[#FFF9F7]">
      <header className="sticky top-0 z-10 border-b border-pink-100 bg-white px-4 py-4">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <Link to="/chats" className="text-xl text-gray-500">
            ←
          </Link>

          <ProfileImage
            image={otherUser?.profileImage}
            nickname={otherNickname ?? '교환 상대'}
          />

          <div className="min-w-0 flex-1">
            <h1 className="truncate font-bold text-[#493C42]">
              {otherNickname}
            </h1>

            <p className="text-xs text-pink-400">
              GOODS SWAP 교환 채팅
            </p>
          </div>

          <span
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
              isCompleted
                ? 'bg-purple-50 text-purple-500'
                : 'bg-green-50 text-green-600'
            }`}
          >
            {isCompleted ? '거래 완료 🎉' : '매칭 완료'}
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-3 py-5 sm:px-4">
        <section className="mb-5 rounded-2xl border border-pink-100 bg-[#FFF4F6] px-4 py-3">
          <p className="text-xs font-bold text-[#E78BAE]">
            🛡️ 안전 교환 안내
          </p>

          <p className="mt-1 text-xs leading-5 text-[#6B5560]">
            반값택배(편의점 점포명) 이용을 권장하며, 개인정보는 꼭 필요한
            만큼만 공유해 주세요. 거래 완료 후 7일이 지나면 채팅 내역은 자동
            삭제돼요.
          </p>
        </section>

        <section className="mb-5 rounded-2xl border border-pink-100 bg-white p-4 sm:p-5">
          <p className="text-xs text-gray-400">
            매칭된 교환 신청 정보
          </p>

          <h2 className="mt-3 font-bold text-[#493C42]">
            🎁 {matchedApplication.item}
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            상품 상태: {matchedApplication.condition}
          </p>

          <div className="mt-4 rounded-xl bg-pink-50 p-4">
            <p className="text-xs font-semibold text-pink-500">
              신청자가 남긴 메시지
            </p>

            <p className="mt-2 text-sm leading-6 text-gray-600">
              {matchedApplication.message}
            </p>
          </div>

          <p className="mt-3 text-right text-xs text-gray-400">
            신청일: {matchedApplication.date}
          </p>
        </section>

        <section className="mb-5 rounded-2xl border border-pink-100 bg-white p-4 sm:p-5">
          <button
            type="button"
            onClick={() => setDealPanelOpen((prev) => !prev)}
            className="flex w-full items-center justify-between text-left"
          >
            <div className="flex items-center gap-2">
              <span className="text-lg">📦</span>

              <div>
                <p className="text-sm font-bold text-[#493C42]">
                  운송장 공유 · 거래 완료
                </p>
                <p className="mt-0.5 text-xs text-gray-400">
                  {isCompleted
                    ? '거래가 완료된 채팅방이에요.'
                    : '운송장을 공유하고 거래를 완료 처리해 보세요.'}
                </p>
              </div>
            </div>

            <span className="ml-3 shrink-0 text-xs text-gray-400">
              {dealPanelOpen ? '접기 ▲' : '펼치기 ▼'}
            </span>
          </button>

          {dealPanelOpen && (
            <div className="mt-5 space-y-4">
              <div className="rounded-2xl bg-[#FFF9F7] p-4">
                <p className="text-xs font-bold text-[#E78BAE]">
                  내 운송장 정보
                </p>

                <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_2fr]">
                  <input
                    value={trackingCarrier}
                    onChange={(event) =>
                      setTrackingCarrier(event.target.value)
                    }
                    placeholder="택배사 (예: CJ대한통운)"
                    maxLength={40}
                    className="rounded-xl border border-pink-100 bg-white px-3 py-2.5 text-sm outline-none focus:border-pink-300"
                  />

                  <input
                    value={trackingNumber}
                    onChange={(event) =>
                      setTrackingNumber(event.target.value)
                    }
                    placeholder="운송장 번호"
                    maxLength={60}
                    className="rounded-xl border border-pink-100 bg-white px-3 py-2.5 text-sm outline-none focus:border-pink-300"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleSaveTracking}
                  disabled={isSavingTracking}
                  className="mt-3 w-full rounded-xl bg-[#E78BAE] py-2.5 text-sm font-bold text-white transition hover:bg-[#F5A8C7] disabled:cursor-not-allowed disabled:bg-gray-300"
                >
                  {isSavingTracking
                    ? '저장 중...'
                    : myTrackingNumber
                      ? '내 운송장 수정'
                      : '내 운송장 저장'}
                </button>
              </div>

              <div className="rounded-2xl border border-dashed border-pink-200 bg-white p-4">
                <p className="text-xs font-bold text-gray-400">
                  {otherNickname}님의 운송장 정보
                </p>

                {otherTrackingNumber ? (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                    <span className="rounded-full bg-pink-50 px-3 py-1 text-xs font-bold text-[#E78BAE]">
                      {otherTrackingCarrier || '택배사 미입력'}
                    </span>
                    <span className="font-semibold text-[#493C42]">
                      {otherTrackingNumber}
                    </span>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-gray-400">
                    아직 상대방이 운송장을 등록하지 않았어요.
                  </p>
                )}
              </div>

              {isCompleted ? (
                <div className="rounded-2xl bg-purple-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-purple-500">
                        🎉 거래 완료
                      </p>
                      {match?.completedAt && (
                        <p className="mt-1 text-xs text-gray-400">
                          완료 시각: {formatDateTime(match.completedAt)}
                        </p>
                      )}
                    </div>

                    {typeof otherUserId === 'number' && (
                      <Link
                        to={`/shop/${otherUserId}`}
                        className="rounded-full border border-pink-200 bg-white px-4 py-2 text-xs font-bold text-[#E78BAE] transition hover:bg-pink-50"
                      >
                        {otherNickname}님 교환터 →
                      </Link>
                    )}
                  </div>

                  <div className="mt-4 rounded-xl bg-white p-4">
                    {myReview ? (
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-bold text-[#493C42]">
                            ✅ 후기 작성 완료
                          </p>
                          <span className="text-sm tracking-tight">
                            <span className="text-[#E78BAE]">
                              {'★'.repeat(myReview.rating)}
                            </span>
                            <span className="text-pink-100">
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
                        <p className="text-sm font-semibold text-[#493C42]">
                          {otherNickname}님과의 교환은 어떠셨나요?
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                          별점과 한 줄 후기로 따뜻한 마음을 전해 주세요.
                        </p>

                        <button
                          type="button"
                          onClick={handleOpenReviewModal}
                          disabled={!isReviewChecked}
                          className="mt-3 w-full rounded-xl bg-pink-400 py-2.5 text-sm font-bold text-white transition hover:bg-pink-500 disabled:cursor-not-allowed disabled:bg-gray-300"
                        >
                          {isReviewChecked
                            ? '후기 작성하기 💌'
                            : '확인 중...'}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl bg-pink-50 p-4">
                  <p className="text-xs leading-5 text-gray-500">
                    굿즈를 주고받았다면 거래 완료를 눌러 주세요. 완료 후
                    서로 후기를 남길 수 있어요.
                  </p>

                  <button
                    type="button"
                    onClick={handleCompleteMatch}
                    disabled={isCompleting}
                    className="mt-3 w-full rounded-xl bg-[#E78BAE] py-3 text-sm font-bold text-white transition hover:bg-[#F5A8C7] disabled:cursor-not-allowed disabled:bg-gray-300"
                  >
                    {isCompleting ? '처리 중...' : '거래 완료 처리 🎉'}
                  </button>
                </div>
              )}
            </div>
          )}
        </section>

        <section className="mb-4 flex-1 space-y-4 rounded-2xl bg-[#FFF1F3] p-3 sm:p-5">
          <div className="py-2 text-center">
            <span className="rounded-full bg-white px-4 py-2 text-xs text-gray-400">
              교환 상대와 안전하게 대화해 보세요 💌
            </span>
          </div>

          {messages.length === 0 ? (
            <div className="py-12 text-center">
              <div className="text-4xl">💌</div>

              <p className="mt-4 text-sm font-semibold text-[#493C42]">
                교환 상대와 첫 대화를 시작해 보세요!
              </p>

              <p className="mt-2 text-xs text-gray-400">
                굿즈 상태와 배송 방법을 이야기해 보세요.
              </p>
            </div>
          ) : (
            messages.map((item) => {
              const isMine = item.senderId === currentUser.id
              const sender = getUserById(item.senderId)

              const senderNickname =
                sender?.nickname ?? item.senderNickname

              return (
                <div
                  key={item.id}
                  className={`flex items-end gap-2 ${
                    isMine ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {!isMine && (
                    <ProfileImage
                      image={sender?.profileImage}
                      nickname={senderNickname}
                    />
                  )}

                  <div className="max-w-[80%] sm:max-w-[75%]">
                    {!isMine && (
                      <p className="mb-1 ml-1 text-xs text-gray-500">
                        {senderNickname}
                      </p>
                    )}

                    <div
                      className={`whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm leading-6 ${
                        isMine
                          ? 'rounded-br-sm bg-pink-400 text-white'
                          : 'rounded-bl-sm bg-white text-[#493C42]'
                      }`}
                    >
                      {item.content}
                    </div>

                    <p
                      className={`mt-1 text-xs text-gray-400 ${
                        isMine ? 'text-right' : 'text-left'
                      }`}
                    >
                      {getTime(item.createdAt)}
                    </p>
                  </div>

                  {isMine && (
                    <ProfileImage
                      image={currentUser.profileImage}
                      nickname={currentUser.nickname}
                    />
                  )}
                </div>
              )
            })
          )}
        </section>

        <div className="sticky bottom-0 rounded-2xl border border-pink-100 bg-white p-2 shadow-sm">
          <div className="flex items-center gap-2">
            <input
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  handleSend()
                }
              }}
              placeholder="메시지를 입력해 주세요."
              maxLength={1000}
              className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm outline-none"
            />

            <button
              type="button"
              onClick={handleSend}
              disabled={!message.trim() || isSending}
              className="shrink-0 rounded-xl bg-pink-400 px-5 py-3 text-sm font-bold text-white transition hover:bg-pink-500 disabled:cursor-not-allowed disabled:bg-gray-300"
            >
              전송
            </button>
          </div>

          <p className="px-3 pb-1 text-right text-[10px] text-gray-300">
            Enter 키로 전송 · 최대 1,000자
          </p>
        </div>
      </main>

      {reviewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#493C42]">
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
                  onClick={() => setReviewRating(score)}
                  aria-label={`별점 ${score}점`}
                  className={`text-4xl transition hover:scale-110 ${
                    score <= reviewRating
                      ? 'text-[#E78BAE]'
                      : 'text-pink-100'
                  }`}
                >
                  ★
                </button>
              ))}
            </div>

            {reviewRating > 0 && (
              <p className="mt-2 text-center text-xs font-bold text-[#E78BAE]">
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
              onChange={(event) => setReviewContent(event.target.value)}
              placeholder="교환 경험을 짧고 따뜻하게 남겨 주세요."
              rows={3}
              maxLength={500}
              className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-pink-300"
            />

            <p className="mt-1 text-right text-[10px] text-gray-300">
              {reviewContent.length} / 500자
            </p>

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setReviewModalOpen(false)}
                className="flex-1 rounded-xl bg-gray-100 py-3 text-sm font-semibold text-gray-500"
              >
                취소
              </button>

              <button
                type="button"
                onClick={handleSubmitReview}
                disabled={isSubmittingReview}
                className="flex-1 rounded-xl bg-pink-400 py-3 text-sm font-semibold text-white hover:bg-pink-500 disabled:opacity-50"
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
