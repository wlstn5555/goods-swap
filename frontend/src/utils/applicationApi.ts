
import { API_BASE_URL } from '../config/api'
import type { TradeApplication } from './applicationStorage'
import { getToken } from './authStorage'

const API_URL = `${API_BASE_URL}/api/applications`

// 공통 API 요청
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

    throw new Error(message || '교환 신청 요청에 실패했습니다.')
  }

  return text ? (JSON.parse(text) as T) : (undefined as T)
}

// 게시글별 신청 목록
export async function fetchApplicationsByPost(
  postId: number,
): Promise<TradeApplication[]> {
  return request<TradeApplication[]>(
    `${API_URL}/post/${postId}`,
    { method: 'GET' },
  )
}

// 게시글별 신청 개수 (비로그인 공개 조회)
export async function fetchApplicationCountByPost(
  postId: number,
): Promise<number> {
  const response = await fetch(`${API_URL}/post/${postId}/count`, {
    method: 'GET',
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

    throw new Error(message || '교환 신청 개수를 불러오지 못했습니다.')
  }

  const data = text ? (JSON.parse(text) as { count?: number }) : { count: 0 }

  return Number(data.count ?? 0)
}

// 내가 신청한 목록
export async function fetchMyApplications(): Promise<TradeApplication[]> {
  return request<TradeApplication[]>(`${API_URL}/my`, {
    method: 'GET',
  })
}

// 교환 신청 등록
// 교환 신청 등록
export async function createApplicationApi(
  postId: number,
  application: Pick<
    TradeApplication,
    'item' | 'condition' | 'message'
  > & {
    images?: string[]
  },
): Promise<TradeApplication> {
  return request<TradeApplication>(
    `${API_URL}/post/${postId}`,
    {
      method: 'POST',
      body: JSON.stringify({
        ...application,
        images: JSON.stringify(application.images ?? []),
      }),
    },
  )
}

// 신청 수락
export async function acceptApplicationApi(
  postId: number,
  applicationId: number,
): Promise<TradeApplication> {
  return request<TradeApplication>(
    `${API_URL}/post/${postId}/${applicationId}/accept`,
    { method: 'PUT' },
  )
}

// 신청 거절
export async function rejectApplicationApi(
  postId: number,
  applicationId: number,
): Promise<TradeApplication> {
  return request<TradeApplication>(
    `${API_URL}/post/${postId}/${applicationId}/reject`,
    { method: 'PUT' },
  )
}

// 채팅방용 신청 정보 조회
export async function fetchApplicationForChat(
  applicationId: number,
): Promise<TradeApplication> {
  return request<TradeApplication>(
    `${API_URL}/${applicationId}/chat`,
    { method: 'GET' },
  )
}
