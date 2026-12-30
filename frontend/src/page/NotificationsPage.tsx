
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  getMyNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  type AppNotification,
} from '../utils/notificationStorage'

function NotificationsPage() {
  const navigate = useNavigate()

  const [notifications, setNotifications] = useState<AppNotification[]>(
    () => getMyNotifications(),
  )

  const unreadCount = notifications.filter(
    (notification) => !notification.isRead,
  ).length

  const handleRead = (notification: AppNotification) => {
    markNotificationAsRead(notification.id)

    setNotifications((previous) =>
      previous.map((item) =>
        item.id === notification.id
          ? { ...item, isRead: true }
          : item,
      ),
    )

    navigate(notification.link)
  }

  const handleReadAll = () => {
    markAllNotificationsAsRead()

    setNotifications((previous) =>
      previous.map((item) => ({
        ...item,
        isRead: true,
      })),
    )
  }

  const getNotificationIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'new_application':
        return '📩'
      case 'application_accepted':
        return '🎉'
      case 'application_rejected':
        return '📌'
      case 'new_message':
        return '💬'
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
              새로운 교환 소식을 확인해 보세요.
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
              새로운 교환 신청이나 소식이 도착하면 여기에 표시돼요.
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
                key={notification.id}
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
