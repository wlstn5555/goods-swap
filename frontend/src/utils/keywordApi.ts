
import { API_BASE_URL } from '../config/api'
import { getToken } from './authStorage'

const API_URL = `${API_BASE_URL}/api/keywords`

export type KeywordAlert = {
  id: number
  userId: number
  keyword: string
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

    throw new Error(message || '관심 키워드 요청에 실패했습니다.')
  }

  return text ? (JSON.parse(text) as T) : (undefined as T)
}

// 내 관심 키워드 목록 조회
export async function fetchMyKeywordsApi(): Promise<KeywordAlert[]> {
  const data = await request<KeywordAlert[]>(`${API_URL}/my`, {
    method: 'GET',
  })

  return Array.isArray(data) ? data : []
}

// 관심 키워드 등록
export async function addKeywordApi(keyword: string): Promise<KeywordAlert> {
  return request<KeywordAlert>(API_URL, {
    method: 'POST',
    body: JSON.stringify({ keyword }),
  })
}

// 관심 키워드 삭제
export async function deleteKeywordApi(keywordId: number): Promise<void> {
  await request<{ message: string }>(`${API_URL}/${keywordId}`, {
    method: 'DELETE',
  })
}
