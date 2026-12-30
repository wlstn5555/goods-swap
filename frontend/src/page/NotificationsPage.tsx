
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
import { getToken } from '../utils/authStorage'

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

  // 서버 DB 알림(신고·제재 알림) 불러오기
  useEffect(() => {
    const loadServerNotifications = async () => {
      if (!getToken()) return

      try {
        const data = await fetchServerNotificationsApi()
        setServerNotifications(data)
      } catch (error) {
        console.error('서버 알림 조회 실패:', error)
      }
    }

    loadServerNotifications()
  }, [])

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
    <div className="min-h-screen bg-[#FFF9F7] px-4 py-10">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <Link
              to="/"
              className="text-sm text-gray-400 hover:text-pink-500"
            >
              ← 홈으로
            </Link>

            <h1 className="mt-3 text-3xl font-black text-[#493C42]">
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
              className="rounded-full border border-pink-200 bg-white px-4 py-2 text-xs font-bold text-pink-500 transition hover:bg-pink-50"
            >
              모두 읽음
            </button>
          )}
        </div>

        <div className="mb-4 rounded-2xl bg-white p-5">
          <p className="text-sm text-gray-500">
            전체 알림 {notifications.length}개
          </p>
          <p className="mt-1 text-lg font-bold text-[#E78BAE]">
            읽지 않은 알림 {unreadCount}개
          </p>
        </div>

        {notifications.length === 0 ? (
          <div className="rounded-3xl bg-white px-5 py-20 text-center">
            <p className="text-5xl">🔔</p>
            <h2 className="mt-5 text-lg font-bold text-[#493C42]">
              아직 도착한 알림이 없어요.
            </h2>
            <p className="mt-2 text-sm text-gray-400">
              새로운 교환 신청이나 운영 알림이 도착하면 여기에 표시돼요.
            </p>

            <Link
              to="/"
              className="mt-6 inline-block rounded-full bg-pink-400 px-6 py-3 text-sm font-bold text-white hover:bg-pink-500"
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
                className={`flex w-full items-start gap-4 rounded-2xl border p-5 text-left transition hover:border-pink-200 hover:shadow-sm ${
                  notification.isRead
                    ? 'border-gray-100 bg-white'
                    : 'border-pink-200 bg-pink-50/70'
                }`}
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-2xl">
                  {getNotificationIcon(notification.type)}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold text-[#493C42]">
                      {notification.title}
                    </h2>

                    {!notification.isRead && (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-pink-400" />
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
