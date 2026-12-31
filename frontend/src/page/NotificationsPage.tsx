
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  getMyNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  type AppNotification,
} from '../utils/notificationStorage'
import {
  fetchServerNotificationsApi,
  markServerNotificationReadApi,
  type ServerNotification,
} from '../utils/reportApi'
import {
  addKeywordApi,
  deleteKeywordApi,
  fetchMyKeywordsApi,
  type KeywordAlert,
} from '../utils/keywordApi'
import { getToken } from '../utils/authStorage'

const MAX_KEYWORD_COUNT = 10

type DisplayNotification = {
  key: string
  localId?: number
  serverId?: number
  type: string
  title: string
  message: string
  link: string | null
  isRead: boolean
  createdAt: string
  isServer: boolean
}

function NotificationsPage() {
  const navigate = useNavigate()

  const [localNotifications, setLocalNotifications] = useState<
    AppNotification[]
  >(() => getMyNotifications())
  const [serverNotifications, setServerNotifications] = useState<
    ServerNotification[]
  >([])

  // 관심 키워드 알림 관리
  const [keywords, setKeywords] = useState<KeywordAlert[]>([])
  const [keywordInput, setKeywordInput] = useState('')
  const [isKeywordLoading, setIsKeywordLoading] = useState(false)
  const [isKeywordsOpen, setIsKeywordsOpen] = useState(true)

  const isKeywordFull = keywords.length >= MAX_KEYWORD_COUNT

  // 서버 DB 알림(신고·제재·관심 키워드 알림)과 관심 키워드 불러오기
  useEffect(() => {
    const loadServerData = async () => {
      if (!getToken()) return

      try {
        const data = await fetchServerNotificationsApi()
        setServerNotifications(data)
      } catch (error) {
        console.error('서버 알림 조회 실패:', error)
      }

      try {
        const data = await fetchMyKeywordsApi()
        setKeywords(data)
      } catch (error) {
        console.error('관심 키워드 조회 실패:', error)
      }
    }

    loadServerData()
  }, [])

  const handleAddKeyword = async () => {
    const rawKeyword = keywordInput.trim().replace(/\s+/g, ' ')

    if (rawKeyword.length < 2) {
      alert('관심 키워드는 2자 이상 입력해 주세요.')
      return
    }

    if (rawKeyword.length > 20) {
      alert('관심 키워드는 20자 이하로 입력해 주세요.')
      return
    }

    if (keywords.length >= MAX_KEYWORD_COUNT) {
      alert(`관심 키워드는 최대 ${MAX_KEYWORD_COUNT}개까지 등록할 수 있어요.`)
      return
    }

    if (
      keywords.some(
        (item) => item.keyword.toLowerCase() === rawKeyword.toLowerCase(),
      )
    ) {
      alert('이미 등록한 관심 키워드예요.')
      return
    }

    try {
      setIsKeywordLoading(true)
      const saved = await addKeywordApi(rawKeyword)
      setKeywords((previous) => [saved, ...previous])
      setKeywordInput('')
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : '관심 키워드 등록에 실패했어요.',
      )
    } finally {
      setIsKeywordLoading(false)
    }
  }

  const handleDeleteKeyword = async (keywordId: number) => {
    try {
      setIsKeywordLoading(true)
      await deleteKeywordApi(keywordId)
      setKeywords((previous) =>
        previous.filter((item) => item.id !== keywordId),
      )
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : '관심 키워드 삭제에 실패했어요.',
      )
    } finally {
      setIsKeywordLoading(false)
    }
  }

  const notifications: DisplayNotification[] = [
    ...serverNotifications.map((notification) => ({
      key: `server-${notification.id}`,
      serverId: notification.id,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      link: notification.link,
      isRead: notification.isRead,
      createdAt: notification.createdAt,
      isServer: true,
    })),
    ...localNotifications.map((notification) => ({
      key: `local-${notification.id}`,
      localId: notification.id,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      link: notification.link,
      isRead: notification.isRead,
      createdAt: notification.createdAt,
      isServer: false,
    })),
  ].sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )

  const unreadCount = notifications.filter(
    (notification) => !notification.isRead,
  ).length

  const handleRead = async (notification: DisplayNotification) => {
    if (notification.isServer && notification.serverId != null) {
      const serverId = notification.serverId

      if (!notification.isRead) {
        try {
          await markServerNotificationReadApi(serverId)
        } catch (error) {
          console.error('서버 알림 읽음 처리 실패:', error)
        }

        setServerNotifications((previous) =>
          previous.map((item) =>
            item.id === serverId ? { ...item, isRead: true } : item,
          ),
        )
      }

      if (notification.link) {
        navigate(notification.link)
      }
      return
    }

    if (notification.localId != null) {
      const localId = notification.localId

      markNotificationAsRead(localId)

      setLocalNotifications((previous) =>
        previous.map((item) =>
          item.id === localId ? { ...item, isRead: true } : item,
        ),
      )
    }

    if (notification.link) {
      navigate(notification.link)
    }
  }

  const handleReadAll = async () => {
    markAllNotificationsAsRead()

    setLocalNotifications((previous) =>
      previous.map((item) => ({
        ...item,
        isRead: true,
      })),
    )

    const unreadServerNotifications = serverNotifications.filter(
      (notification) => !notification.isRead,
    )

    if (unreadServerNotifications.length === 0) return

    await Promise.all(
      unreadServerNotifications.map(async (notification) => {
        try {
          await markServerNotificationReadApi(notification.id)
        } catch (error) {
          console.error('서버 알림 읽음 처리 실패:', error)
        }
      }),
    )

    setServerNotifications((previous) =>
      previous.map((item) => ({
        ...item,
        isRead: true,
      })),
    )
  }

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'new_application':
        return '📩'
      case 'application_accepted':
        return '🎉'
      case 'application_rejected':
        return '📌'
      case 'new_message':
        return '💬'
      case 'new_jjim':
        return '💗'
      case 'keyword_match':
        return '🔔'
      case 'report_hidden':
        return '🙈'
      case 'report_deleted':
        return '🚫'
      case 'account_suspended':
        return '⏸️'
      case 'account_banned':
        return '⛔'
      default:
        return '🔔'
    }
  }

  const getTime = (date: string) => {
    return new Date(date).toLocaleString('ko-KR', {
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <div className="min-h-screen bg-white px-4 py-10 text-[#1C1A1E]">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <Link
              to="/"
              className="text-sm text-gray-400 hover:text-[#D66A94]"
            >
              ← 홈으로
            </Link>

            <h1 className="mt-3 text-3xl font-black text-[#1C1A1E]">
              내 알림 🔔
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              새로운 교환 소식과 운영정책 알림을 확인해 보세요.
            </p>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleReadAll}
              className="rounded-full border border-[#E9C6D5] bg-white px-4 py-2 text-xs font-bold text-[#D66A94] transition hover:bg-[#FDF4F8]"
            >
              모두 읽음
            </button>
          )}
        </div>

        {/* 🔔 관심 키워드 알림 관리 */}
        <div className="mb-4 rounded-3xl border border-gray-100 bg-white p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-[#1C1A1E]">
                🔔 관심 키워드 알림
              </h2>

              <p className="mt-1 text-xs leading-5 text-gray-400">
                관심 키워드를 등록하면 일치하는 새 굿즈가 올라올 때
                알려드려요.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsKeywordsOpen((previous) => !previous)}
              className="shrink-0 rounded-full border border-[#E9C6D5] bg-white px-3 py-1.5 text-xs font-bold text-[#D66A94] transition hover:bg-[#FDF4F8]"
            >
              {isKeywordsOpen ? '접기' : '열기'}
            </button>
          </div>

          {isKeywordsOpen && (
            <>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-xs font-bold text-gray-400">
                  등록한 키워드
                </span>

                <span className="rounded-full bg-[#FCE8EF] px-3 py-1 text-xs font-bold text-[#D66A94]">
                  {keywords.length}/{MAX_KEYWORD_COUNT}
                </span>
              </div>

              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={keywordInput}
                  onChange={(e) => setKeywordInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (
                      e.key === 'Enter' &&
                      !e.nativeEvent.isComposing &&
                      !isKeywordLoading &&
                      !isKeywordFull
                    ) {
                      e.preventDefault()
                      handleAddKeyword()
                    }
                  }}
                  maxLength={20}
                  placeholder="예: 포토카드, 트와이스"
                  className="min-w-0 flex-1 rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#1C1A1E] outline-none placeholder:text-gray-400 focus:border-[#D66A94]"
                />

                <button
                  type="button"
                  onClick={handleAddKeyword}
                  disabled={isKeywordLoading || isKeywordFull}
                  className="shrink-0 rounded-2xl bg-[#D66A94] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#C25C86] disabled:opacity-50"
                >
                  추가
                </button>
              </div>

              <p className="mt-2 text-xs text-gray-400">
                2자 이상 20자 이하 · 최대 {MAX_KEYWORD_COUNT}개까지 등록할 수
                있어요.
              </p>

              {keywords.length === 0 ? (
                <p className="mt-4 rounded-2xl border border-dashed border-gray-100 bg-[#FAF9FB] px-4 py-6 text-center text-sm text-gray-400">
                  아직 등록한 관심 키워드가 없어요.
                </p>
              ) : (
                <div className="mt-4 flex flex-wrap gap-2">
                  {keywords.map((keyword) => (
                    <span
                      key={keyword.id}
                      className="flex items-center gap-2 rounded-full border border-[#F3DCE6] bg-[#FDF4F8] px-3 py-1.5 text-sm font-bold text-[#1C1A1E]"
                    >
                      #{keyword.keyword}

                      <button
                        type="button"
                        onClick={() => handleDeleteKeyword(keyword.id)}
                        disabled={isKeywordLoading}
                        aria-label={`${keyword.keyword} 키워드 삭제`}
                        title="키워드 삭제"
                        className="flex h-5 w-5 items-center justify-center rounded-full text-sm text-[#D66A94] transition hover:bg-[#F9DCE8] hover:text-[#B8507A] disabled:opacity-50"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        <div className="mb-4 rounded-2xl border border-gray-100 bg-white p-5">
          <p className="text-sm text-gray-500">
            전체 알림 {notifications.length}개
          </p>
          <p className="mt-1 text-lg font-bold text-[#D66A94]">
            읽지 않은 알림 {unreadCount}개
          </p>
        </div>

        {notifications.length === 0 ? (
          <div className="rounded-3xl border border-gray-100 bg-white px-5 py-20 text-center">
            <p className="text-5xl">🔔</p>
            <h2 className="mt-5 text-lg font-bold text-[#1C1A1E]">
              아직 도착한 알림이 없어요.
            </h2>
            <p className="mt-2 text-sm text-gray-400">
              새로운 교환 신청이나 운영 알림이 도착하면 여기에 표시돼요.
            </p>

            <Link
              to="/"
              className="mt-6 inline-block rounded-full bg-[#D66A94] px-6 py-3 text-sm font-bold text-white hover:bg-[#C25C86]"
            >
              굿즈 구경하기
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((notification) => (
              <button
                key={notification.key}
                type="button"
                onClick={() => handleRead(notification)}
                className={`flex w-full items-start gap-4 rounded-2xl border p-5 text-left transition hover:border-[#E9C6D5] hover:shadow-sm ${
                  notification.isRead
                    ? 'border-gray-100 bg-white'
                    : 'border-[#E9C6D5] bg-[#FDF4F8]'
                }`}
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-gray-100 bg-white text-2xl">
                  {getNotificationIcon(notification.type)}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold text-[#1C1A1E]">
                      {notification.title}
                    </h2>

                    {!notification.isRead && (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-[#D66A94]" />
                    )}
                  </div>

                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-600">
                    {notification.message}
                  </p>

                  <p className="mt-3 text-xs text-gray-400">
                    {getTime(notification.createdAt)}
                  </p>
                </div>

                <span className="mt-1 shrink-0 text-gray-300">
                  →
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default NotificationsPage
