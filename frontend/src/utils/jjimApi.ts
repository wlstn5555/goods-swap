import { API_BASE_URL } from '../config/api'
import { getToken } from './authStorage'

const API_URL = `${API_BASE_URL}/api/jjims`

export type ToggleJjimResponse = {
  jjimed: boolean
  count: number
}

// 공통 응답 처리 (실패 시 서버 message 추출)
async function parseResponse<T>(
  response: Response,
  fallback: string,
): Promise<T> {
  const text = await response.text()

  if (!response.ok) {
    let message = text

    try {
      const data = JSON.parse(text)
      message = data.message || text
    } catch {
      // 일반 문자열 응답 처리
    }

    throw new Error(message || fallback)
  }

  return text ? (JSON.parse(text) as T) : (undefined as T)
}

// 내가 찜한 게시글 ID 목록 (비로그인 시 빈 목록)
export async function fetchMyJjimsApi(): Promise<number[]> {
  const token = getToken()

  if (!token) return []

  const response = await fetch(`${API_URL}/my`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (response.status === 401) return []

  const data = await parseResponse<number[]>(
    response,
    '찜 목록을 불러오지 못했습니다.',
  )

  return Array.isArray(data) ? data.map((id) => Number(id)) : []
}

// 찜하기 / 찜 취소 토글 (JWT 필수)
export async function toggleJjimApi(
  postId: number,
): Promise<ToggleJjimResponse> {
  const token = getToken()

  if (!token) {
    throw new Error('로그인이 필요합니다.')
  }

  const response = await fetch(`${API_URL}/post/${postId}/toggle`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  const data = await parseResponse<Partial<ToggleJjimResponse>>(
    response,
    '찜 처리에 실패했습니다.',
  )

  return {
    jjimed: Boolean(data?.jjimed),
    count: Number(data?.count ?? 0),
  }
}

// 게시글 찜 개수 조회 (비로그인 공개 조회)
export async function fetchJjimCountApi(postId: number): Promise<number> {
  const response = await fetch(`${API_URL}/post/${postId}/count`, {
    method: 'GET',
  })

  const data = await parseResponse<{ count?: number }>(
    response,
    '찜 개수를 불러오지 못했습니다.',
  )

  return Number(data?.count ?? 0)
}
