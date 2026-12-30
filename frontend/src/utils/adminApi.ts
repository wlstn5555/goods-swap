
import { API_BASE_URL } from '../config/api'
import { getToken } from './authStorage'

const API_URL = `${API_BASE_URL}/api/admin`

export type AdminReportDetail = {
  id: number
  reason: string
  detail: string | null
  createdAt: string
}

export type AdminAuthorInfo = {
  id: number
  nickname: string
  accountStatus: string
  violationCount: number
  suspendedUntil: string | null
}

export type AdminReportedPost = {
  postId: number
  title: string
  category: string
  wanted: string
  authorId: number | null
  authorNickname: string
  status: string
  reportCount: number
  moderationReason: string | null
  moderatedAt: string | null
  createdAt: string
  reports: AdminReportDetail[]
  author: AdminAuthorInfo | null
}

export type AdminUser = {
  id: number
  username: string | null
  nickname: string
  email: string | null
  role: string
  createdAt: string | null
  accountStatus: string
  suspendedUntil: string | null
  violationCount: number
}

export type AdminActionResponse = {
  message: string
  [key: string]: unknown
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

    throw new Error(message || '관리자 요청에 실패했습니다.')
  }

  return text ? (JSON.parse(text) as T) : (undefined as T)
}

// 관리자 권한 확인
export async function checkIsAdminApi(): Promise<boolean> {
  const data = await request<{ isAdmin?: boolean }>(
    `${API_URL}/me/check`,
    { method: 'GET' },
  )

  return Boolean(data?.isAdmin)
}

// 신고·제재 게시글 목록 조회
export async function fetchAdminReportsApi(): Promise<AdminReportedPost[]> {
  const data = await request<AdminReportedPost[]>(
    `${API_URL}/reports`,
    { method: 'GET' },
  )

  return Array.isArray(data) ? data : []
}

// 가입 회원 현황 목록 조회 (최신 가입순)
export async function fetchAdminUsers(): Promise<AdminUser[]> {
  const data = await request<AdminUser[]>(`${API_URL}/users`, {
    method: 'GET',
  })

  return Array.isArray(data) ? data : []
}

// 게시글 복구
export async function restorePostAdminApi(
  postId: number,
): Promise<AdminActionResponse> {
  return request<AdminActionResponse>(
    `${API_URL}/posts/${postId}/restore`,
    { method: 'PUT' },
  )
}

// 게시글 강제 삭제
export async function forceDeletePostAdminApi(
  postId: number,
  reason: string,
): Promise<AdminActionResponse> {
  return request<AdminActionResponse>(
    `${API_URL}/posts/${postId}/delete`,
    {
      method: 'PUT',
      body: JSON.stringify({ reason }),
    },
  )
}

// 계정 이용 제한 해제
export async function unlockUserAdminApi(
  userId: number,
): Promise<AdminActionResponse> {
  return request<AdminActionResponse>(
    `${API_URL}/users/${userId}/unlock`,
    { method: 'PUT' },
  )
}
