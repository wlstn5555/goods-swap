
import { getCurrentUser } from './authStorage'
import { toServerTimestamp } from './dateFormat'

export type NotificationType =
  | 'new_application'
  | 'application_accepted'
  | 'application_rejected'
  | 'match_cancelled'
  | 'new_message'
  | 'new_jjim'

export type AppNotification = {
  id: number
  userId: number
  type: NotificationType
  title: string
  message: string
  link: string
  isRead: boolean
  createdAt: string
}

const STORAGE_KEY = 'goods-swap-notifications'

// 전체 알림 조회
export function getNotifications(): AppNotification[] {
  const saved = localStorage.getItem(STORAGE_KEY)

  if (!saved) return []

  try {
    return JSON.parse(saved) as AppNotification[]
  } catch {
    return []
  }
}

// 현재 로그인한 사용자의 알림 조회
export function getMyNotifications(): AppNotification[] {
  const currentUser = getCurrentUser()

  if (!currentUser) return []

  return getNotifications()
    .filter((notification) => notification.userId === currentUser.id)
    .sort(
      (a, b) =>
        toServerTimestamp(b.createdAt) - toServerTimestamp(a.createdAt),
    )
}

// 읽지 않은 알림 개수
export function getUnreadNotificationCount(): number {
  return getMyNotifications().filter(
    (notification) => !notification.isRead,
  ).length
}

// 알림 생성
export function createNotification(
  notification: Omit<AppNotification, 'id' | 'isRead' | 'createdAt'>,
): void {
  const notifications = getNotifications()

  const newNotification: AppNotification = {
    ...notification,
    id: Date.now() + Math.floor(Math.random() * 1000),
    isRead: false,
    createdAt: new Date().toISOString(),
  }

  notifications.push(newNotification)

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(notifications),
  )
}

// 알림 읽음 처리
export function markNotificationAsRead(id: number): void {
  const notifications = getNotifications()

  const updatedNotifications = notifications.map((notification) =>
    notification.id === id
      ? { ...notification, isRead: true }
      : notification,
  )

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(updatedNotifications),
  )
}

// 모든 알림 읽음 처리
export function markAllNotificationsAsRead(): void {
  const currentUser = getCurrentUser()

  if (!currentUser) return

  const notifications = getNotifications().map((notification) =>
    notification.userId === currentUser.id
      ? { ...notification, isRead: true }
      : notification,
  )

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(notifications),
  )
}
