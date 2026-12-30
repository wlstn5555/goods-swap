
import { API_BASE_URL } from '../config/api'
import { getToken } from './authStorage'

const API_URL = `${API_BASE_URL}/api/reports`

export type ReportSubmitResult = {
  reportCount: number
  postStatus: string
  message: string
}

export type ServerNotification = {
  id: number
  userId: number
  type: string
  title: string
  message: string
  link: string | null
  isRead: boolean
  createdAt: string
}

// 공통 API 요청 (JWT Bearer)
async function request<T>(
  url: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getToken()

  if (!token) {
    throw new Error('로그인이 필요합니다.')
  }

  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  })

  const text = await response.text()

  if (!response.ok) {
    let message = text

    try {
      const data = JSON.parse(text)
      message = data.message || text
    } catch {
      // 일반 문자열 응답 처리
    }

    throw new Error(message || '신고 요청에 실패했습니다.')
  }

  return text ? (JSON.parse(text) as T) : (undefined as T)
}

// 게시글 신고 접수
export async function submitReportApi(
  postId: number,
  reason: string,
  detail: string,
): Promise<ReportSubmitResult> {
  return request<ReportSubmitResult>(
    `${API_URL}/post/${postId}`,
    {
      method: 'POST',
      body: JSON.stringify({ reason, detail }),
    },
  )
}

// 서버 DB 알림 목록 조회
export async function fetchServerNotificationsApi(): Promise<ServerNotification[]> {
  const data = await request<ServerNotification[]>(
    `${API_URL}/my-notifications`,
    { method: 'GET' },
  )

  return Array.isArray(data) ? data : []
}

// 서버 DB 알림 읽음 처리
export async function markServerNotificationReadApi(
  notificationId: number,
): Promise<ServerNotification> {
  return request<ServerNotification>(
    `${API_URL}/my-notifications/${notificationId}/read`,
    { method: 'PUT' },
  )
}
