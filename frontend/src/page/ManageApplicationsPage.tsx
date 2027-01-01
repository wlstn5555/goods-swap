import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  getApplicationsByPost,
  type TradeApplication,
} from '../utils/applicationStorage'
import {
  fetchApplicationsByPost,
  rejectApplicationApi,
} from '../utils/applicationApi'
import { getCurrentUser } from '../utils/authStorage'
import {
  confirmMatchApi,
  fetchMatchByPost,
  type TradeMatch,
} from '../utils/matchApi'
import { createNotification } from '../utils/notificationStorage'
import { fetchTradePost } from '../utils/tradePostApi'
import type { TradePost } from '../utils/tradePostStorage'
import { formatKstDateTime } from '../utils/dateFormat'

function parseApplicationImages(images?: string[] | string | null): string[] {
  if (!images) return []

  if (Array.isArray(images)) return images

  try {
    const parsed = JSON.parse(images)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function formatApplicationDate(application: TradeApplication): string {
  // 서버는 createdAt을 내려주고, 예전 로컬 데이터는 date를 쓴다.
  const value = application.date ?? application.createdAt ?? ''

  return formatKstDateTime(value)
}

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
        className="h-14 w-14 shrink-0 rounded-full border-2 border-gray-100 object-cover"
      />
    )
  }

  return (
    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#FCE8EF] text-2xl">
      🌸
    </div>
  )
}

function ManageApplicationsPage() {
  const { postId } = useParams()
  const navigate = useNavigate()

  const numericPostId = Number(postId)

  const [applications, setApplications] = useState<
    Awaited<ReturnType<typeof fetchApplicationsByPost>>
  >(() => getApplicationsByPost(postId ?? ''))

  const [selectedId, setSelectedId] = useState<number | null>(null)

  const [matched, setMatched] = useState<TradeMatch | undefined>(undefined)

  const [post, setPost] = useState<TradePost | null>(null)
  const [postLoading, setPostLoading] = useState(
    () => !Number.isNaN(numericPostId),
  )

  const [confirmAcceptOpen, setConfirmAcceptOpen] = useState(false)
  const [confirmRejectId, setConfirmRejectId] = useState<number | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [actionError, setActionError] = useState('')
  const [actionMessage, setActionMessage] = useState('')

  const currentUser = getCurrentUser()
  const currentUserId = currentUser?.id

  const isOwner =
    !!post &&
    !!currentUser &&
    post.userId === currentUser.id

  const selectedApplication = applications.find(
    (application) => application.id === matched?.applicationId,
  )

  useEffect(() => {
  const loadPost = async () => {
    try {
      const data = await fetchTradePost(numericPostId)
      setPost(data)
    } catch (error) {
      console.error('게시글 조회 실패:', error)
      setPost(null)
    } finally {
      setPostLoading(false)
    }
  }

  if (!Number.isNaN(numericPostId)) {
    loadPost()
  }
}, [numericPostId])

  useEffect(() => {
    const loadApplications = async () => {
      try {
        const data = await fetchApplicationsByPost(numericPostId)
        setApplications(data)
      } catch (error) {
        console.error('신청 목록 조회 실패:', error)
      }
    }

    if (!Number.isNaN(numericPostId)) {
      loadApplications()
    }
  }, [numericPostId])

  useEffect(() => {
    if (!currentUserId) {
      navigate('/login')
      return
    }

    if (postLoading) return

    if (!post) {
      navigate('/')
      return
    }

    if (post.userId !== currentUserId) {
      navigate(`/product/${numericPostId}`)
    }
  }, [currentUserId, postLoading, post, navigate, numericPostId])

  useEffect(() => {
    const loadMatch = async () => {
      try {
        const data = await fetchMatchByPost(numericPostId)

        // 취소된 매칭은 다른 신청자를 다시 선택할 수 있도록 매칭 없음으로 처리한다.
        setMatched(data && data.status !== 'cancelled' ? data : undefined)
      } catch (error) {
        console.error('매칭 정보 조회 실패:', error)
      }
    }

    if (!Number.isNaN(numericPostId)) {
      loadMatch()
    }
  }, [numericPostId])

  
  // 수락 전 1단계: 검증 후 인라인 확인 박스를 연다
  const openAcceptConfirm = () => {
    setActionError('')
    setActionMessage('')
    setConfirmRejectId(null)

    if (!isOwner) {
      setActionError('게시글 작성자만 신청자를 선택할 수 있어요.')
      return
    }

    if (matched) {
      setActionError('이미 매칭이 완료된 게시글이에요.')
      return
    }

    if (selectedId === null) {
      setActionError('교환할 신청자를 먼저 선택해 주세요.')
      return
    }

    const targetApplication = applications.find(
      (application) => application.id === selectedId,
    )

    if (
      !targetApplication ||
      (targetApplication.status &&
        targetApplication.status !== 'pending')
    ) {
      setActionError('선택할 수 없는 신청이에요.')
      return
    }

    if (!post) return

    setConfirmAcceptOpen(true)
  }

  // 수락 2단계: 인라인 확인 후 실제 매칭 확정 API 호출
  const handleConfirm = async () => {
    if (isProcessing || !post || selectedId === null) return

    setActionError('')
    setActionMessage('')

    try {
      setIsProcessing(true)

      const result = await confirmMatchApi(
        numericPostId,
        selectedId,
      )

      applications.forEach((application) => {
        if (typeof application.userId !== 'number') {
          return
        }

        // 이전에 취소된 매칭의 신청에는 마감 알림을 다시 보내지 않는다.
        if (application.status === 'cancelled') {
          return
        }

        if (application.id === selectedId) {
          createNotification({
            userId: application.userId,
            type: 'application_accepted',
            title: '🎉 교환 상대가 확정됐어요!',
            message: `"${post.title}" 게시글의 교환 상대로 선택됐어요. 채팅을 시작해 보세요!`,
            link: `/chat/${selectedId}`,
          })
        } else {
          createNotification({
            userId: application.userId,
            type: 'application_rejected',
            title: '교환 신청이 마감됐어요.',
            message: `"${post.title}" 게시글이 다른 신청자와 매칭되어 신청이 마감됐어요. 다음 교환 기회를 이용해 주세요!`,
            link: `/product/${numericPostId}`,
          })
        }
      })

      setMatched(result)

      const updatedApplications =
        await fetchApplicationsByPost(numericPostId)

      setApplications(updatedApplications)
      setSelectedId(null)
      setConfirmAcceptOpen(false)
      setActionMessage('교환 상대가 결정됐어요!')
    } catch (error) {
      setConfirmAcceptOpen(false)
      setActionError(
        error instanceof Error
          ? error.message
          : '매칭 처리 중 오류가 발생했습니다.',
      )
    } finally {
      setIsProcessing(false)
    }
  }

  // 거절 전 1단계: 검증 후 해당 신청 카드 안에 인라인 확인을 연다
  const openRejectConfirm = (application: TradeApplication) => {
    setActionError('')
    setActionMessage('')
    setConfirmAcceptOpen(false)

    if (!isOwner) {
      setActionError('게시글 작성자만 신청을 거절할 수 있어요.')
      return
    }

    if (matched) {
      setActionError('이미 매칭이 완료된 게시글이에요.')
      return
    }

    if (application.status && application.status !== 'pending') {
      setActionError('이미 처리된 신청이에요.')
      return
    }

    setConfirmRejectId(application.id)
  }

  // 거절 2단계: 인라인 확인 후 거절 API 호출
  const handleReject = async (application: TradeApplication) => {
    if (isProcessing) return

    setActionError('')
    setActionMessage('')

    try {
      setIsProcessing(true)

      await rejectApplicationApi(numericPostId, application.id)

      const updatedApplications =
        await fetchApplicationsByPost(numericPostId)

      setApplications(updatedApplications)

      if (selectedId === application.id) {
        setSelectedId(null)
      }

      setConfirmRejectId(null)
      setActionMessage('교환 신청을 거절했어요.')
    } catch (error) {
      setConfirmRejectId(null)
      setActionError(
        error instanceof Error
          ? error.message
          : '신청 거절 중 오류가 발생했습니다.',
      )
    } finally {
      setIsProcessing(false)
    }
  }

  if (postLoading || !post || !isOwner) return null

  return (
    <main className="min-h-screen bg-white px-4 py-10 text-[#1C1A1E]">
      <div className="mx-auto max-w-3xl">
        <Link
          to={`/product/${postId}`}
          className="text-sm text-gray-500 hover:text-[#D66A94]"
        >
          ← 게시글로 돌아가기
        </Link>

        <div className="mb-8 mt-6">
          <p className="text-xs font-bold tracking-[0.18em] text-[#D66A94] sm:text-sm">
            GOODS SWAP
          </p>

          <h1 className="mt-2 text-3xl font-bold text-[#1C1A1E]">
            교환 신청 관리
          </h1>

          <p className="mt-3 text-sm text-gray-500">
            신청자의 교환 굿즈와 메시지를 확인하고 한 명을 선택해 주세요.
          </p>
        </div>

        {actionError && (
          <p
            role="alert"
            className="mb-6 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold leading-6 text-red-500"
          >
            {actionError}
          </p>
        )}

        {actionMessage && (
          <p
            role="status"
            className="mb-6 rounded-2xl border border-[#F3DCE6] bg-[#FDF4F8] px-4 py-3 text-sm font-semibold leading-6 text-[#D66A94]"
          >
            {actionMessage}
          </p>
        )}

        <div className="mb-6 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-gray-100 bg-[#FAF9FB] p-5">
            <p className="text-sm text-gray-400">전체 신청</p>
            <p className="mt-2 text-2xl font-bold text-[#1C1A1E]">
              {applications.length}명
            </p>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-[#FAF9FB] p-5">
            <p className="text-sm text-gray-400">진행 상태</p>
            <p className="mt-2 text-lg font-bold text-[#D66A94]">
              {matched ? '매칭 완료' : '신청자 선택 중'}
            </p>
          </div>
        </div>

        {matched && (
          <section className="mb-6 rounded-3xl border border-gray-100 bg-white p-6">
            <div className="text-center">
              <div className="text-5xl">🎉</div>

              <h2 className="mt-4 text-xl font-bold text-[#1C1A1E]">
                교환 상대가 결정됐어요!
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                선택한 신청자는 수락되었고 다른 신청은 마감됐어요.
              </p>
            </div>

            {selectedApplication && (
              <div className="mt-6 rounded-2xl border border-[#F3DCE6] bg-[#FDF4F8] p-5">
                <div className="flex items-center gap-3">
                  <ProfileImage
                    image={selectedApplication.profileImage}
                    nickname={selectedApplication.nickname}
                  />

                  <div>
                    <p className="font-bold text-[#1C1A1E]">
                      {selectedApplication.nickname}
                    </p>
                    <p className="text-xs text-[#D66A94]">
                      최종 교환 상대
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-sm text-gray-600">
                  교환 굿즈: {selectedApplication.item}
                </p>

                <p className="mt-1 text-sm text-gray-600">
                  상품 상태: {selectedApplication.condition}
                </p>

                <p className="mt-3 text-sm text-gray-600">
                  메시지: {selectedApplication.message}
                </p>
              </div>
            )}

            <Link
              to={`/chat/${matched.applicationId}`}
              className="mt-6 block rounded-full bg-[#D66A94] py-4 text-center font-bold text-white transition hover:bg-[#C25C86]"
            >
              채팅 시작하기
            </Link>
          </section>
        )}

        {applications.length === 0 ? (
          <section className="rounded-3xl border border-gray-100 bg-white px-6 py-16 text-center">
            <div className="text-5xl">📭</div>

            <h2 className="mt-5 text-lg font-bold text-[#1C1A1E]">
              아직 교환 신청이 없어요.
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-400">
              다른 사용자가 이 게시글에 교환 신청을 하면
              여기에 신청자 정보가 표시됩니다.
            </p>
          </section>
        ) : (
          <>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#1C1A1E]">
                신청자 목록
              </h2>

              <span className="text-sm text-gray-400">
                총 {applications.length}명
              </span>
            </div>

            <div className="space-y-4">
              {applications.map((application) => {
                const isAccepted = application.status === 'accepted'
                const isRejected = application.status === 'rejected'
                const isCancelled = application.status === 'cancelled'
                const isPending =
                  !isAccepted && !isRejected && !isCancelled

                return (
                  <div
                    key={application.id}
                    className={`w-full rounded-3xl border-2 bg-white transition ${
                      isAccepted
                        ? 'border-green-300'
                        : isRejected || isCancelled
                          ? 'border-transparent opacity-60'
                          : selectedId === application.id
                            ? 'border-[#D66A94] shadow-md'
                            : 'border-gray-100 shadow-sm hover:border-[#E9C6D5]'
                    }`}
                  >
                    <button
                      type="button"
                      disabled={!!matched || !isPending}
                      onClick={() => {
                        setSelectedId(application.id)
                        setConfirmAcceptOpen(false)
                        setActionError('')
                      }}
                      className="w-full rounded-3xl p-5 text-left disabled:cursor-default"
                    >
                    <div className="flex items-start gap-4">
                      <ProfileImage
                        image={application.profileImage}
                        nickname={application.nickname}
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-bold text-[#1C1A1E]">
                            {application.nickname}
                          </h3>

                          <span
                            className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                              isAccepted
                                ? 'bg-green-100 text-green-700'
                                : isRejected
                                  ? 'bg-red-50 text-red-500'
                                  : isCancelled
                                    ? 'bg-gray-100 text-gray-500'
                                    : selectedId === application.id
                                      ? 'bg-[#FCE8EF] text-[#D66A94]'
                                      : 'bg-gray-100 text-gray-400'
                            }`}
                          >
                            {isAccepted
                              ? '교환 상대 확정'
                              : isRejected
                                ? '거절됨'
                                : isCancelled
                                  ? '매칭 취소됨'
                                  : selectedId === application.id
                                    ? '선택됨'
                                    : '선택하기'}
                          </span>
                        </div>

                        <p className="mt-2 text-sm font-semibold text-gray-700">
                          교환 제안: {application.item}
                        </p>

                        <p className="mt-1 text-xs text-gray-400">
                          상품 상태: {application.condition}
                        </p>

                        {parseApplicationImages(application.images).length > 0 && (
                          <div className="mt-4">
                            <p className="mb-2 text-sm font-semibold text-gray-700">
                              교환 제안 사진
                            </p>

                            <div className="grid grid-cols-3 gap-2">
                              {parseApplicationImages(application.images).map((image, index) => (
                                <img
                                  key={index}
                                  src={image}
                                  alt={`교환 제안 사진 ${index + 1}`}
                                  className="aspect-square w-full rounded-xl border border-gray-100 object-cover"
                                />
                              ))}
                            </div>
                          </div>
                        )}

                        <p className="mt-3 rounded-xl border border-gray-100 bg-[#FAF9FB] p-3 text-sm leading-6 text-gray-600">
                          {application.message}
                        </p>

                        <p className="mt-2 text-right text-xs text-gray-400">
                          {formatApplicationDate(application)}
                        </p>
                      </div>
                    </div>
                    </button>

                    {isPending && !matched && (
                      confirmRejectId === application.id ? (
                        <div className="mx-5 mb-5 rounded-2xl border border-[#F3DCE6] bg-[#FDF4F8] p-4">
                          <p className="text-sm font-bold text-[#1C1A1E]">
                            이 교환 신청을 거절할까요?
                          </p>
                          <p className="mt-1 text-xs leading-5 text-gray-500">
                            거절하면 이 신청은 되돌릴 수 없어요.
                          </p>

                          <div className="mt-3 flex gap-2">
                            <button
                              type="button"
                              onClick={() => setConfirmRejectId(null)}
                              disabled={isProcessing}
                              className="flex-1 rounded-full border border-gray-200 bg-white py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-[#FAF9FB] disabled:opacity-50"
                            >
                              취소
                            </button>

                            <button
                              type="button"
                              onClick={() => handleReject(application)}
                              disabled={isProcessing}
                              className="flex-1 rounded-full bg-[#D66A94] py-2.5 text-sm font-bold text-white transition hover:bg-[#C25C86] disabled:cursor-not-allowed disabled:bg-gray-300"
                            >
                              {isProcessing ? '처리 중...' : '네, 거절할게요'}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex justify-end px-5 pb-5">
                          <button
                            type="button"
                            onClick={() => openRejectConfirm(application)}
                            disabled={isProcessing}
                            className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-bold text-red-500 transition hover:bg-red-100 disabled:opacity-50"
                          >
                            거절
                          </button>
                        </div>
                      )
                    )}
                  </div>
                )
              })}
            </div>

            {!matched && (
              confirmAcceptOpen ? (
                <div className="mt-8 rounded-2xl border border-[#F3DCE6] bg-[#FDF4F8] p-4">
                  <p className="text-sm font-bold text-[#1C1A1E]">
                    선택한 신청자와 교환을 진행할까요?
                  </p>
                  <p className="mt-1 text-xs leading-5 text-gray-500">
                    수락하면 나머지 신청은 자동으로 마감돼요.
                  </p>

                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmAcceptOpen(false)}
                      disabled={isProcessing}
                      className="flex-1 rounded-full border border-gray-200 bg-white py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-[#FAF9FB] disabled:opacity-50"
                    >
                      취소
                    </button>

                    <button
                      type="button"
                      onClick={handleConfirm}
                      disabled={isProcessing}
                      className="flex-1 rounded-full bg-[#D66A94] py-2.5 text-sm font-bold text-white transition hover:bg-[#C25C86] disabled:cursor-not-allowed disabled:bg-gray-300"
                    >
                      {isProcessing ? '처리 중...' : '네, 수락할게요'}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={openAcceptConfirm}
                    disabled={selectedId === null || isProcessing}
                    className="mt-8 w-full rounded-full bg-[#D66A94] py-4 font-bold text-white transition hover:bg-[#C25C86] disabled:cursor-not-allowed disabled:bg-gray-300"
                  >
                    선택한 신청자와 교환 진행하기
                  </button>

                  <p className="mt-3 text-center text-xs text-gray-400">
                    한 명을 선택하면 나머지 신청은 자동으로 마감됩니다.
                  </p>
                </>
              )
            )}
          </>
        )}
      </div>
    </main>
  )
}

export default ManageApplicationsPage
