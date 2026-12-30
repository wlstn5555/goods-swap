
import { API_BASE_URL } from '../config/api'
import type { TradePost } from './tradePostStorage'
import { getToken } from './authStorage'

const API_URL = `${API_BASE_URL}/api/posts`

// 게시글 전체 조회
export async function fetchTradePosts(): Promise<TradePost[]> {
  const response = await fetch(API_URL)

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.message || '게시글을 불러오지 못했습니다.')
  }

  return data.map((post: any) => ({
    ...post,
    id: Number(post.id),
    images: post.images ? JSON.parse(post.images) : [],
    createdAt: post.createdAt,
  }))
}

// 게시글 상세 조회
export async function fetchTradePost(id: number): Promise<TradePost> {
  const response = await fetch(`${API_URL}/${id}`)
  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.message || '게시글을 불러오지 못했습니다.')
  }

  return {
    ...data,
    id: Number(data.id),
    images: data.images ? JSON.parse(data.images) : [],
  }
}

// 게시글 등록
export async function createTradePost(post: TradePost): Promise<TradePost> {
  const token = getToken()

  if (!token) throw new Error('로그인이 필요합니다.')

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      ...post,
      images: JSON.stringify(post.images),
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.message || '게시글 등록에 실패했습니다.')
  }

  return {
    ...data,
    id: Number(data.id),
    images: data.images ? JSON.parse(data.images) : [],
  }
}
// 게시글 수정
export async function updateTradePost(
  id: number,
  post: TradePost,
): Promise<TradePost> {
  const token = getToken()

  if (!token) throw new Error('로그인이 필요합니다.')

  const response = await fetch(`${API_URL}/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      ...post,
      images: JSON.stringify(post.images),
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.message || '게시글 수정에 실패했습니다.')
  }

  return {
    ...data,
    id: Number(data.id),
    images: data.images ? JSON.parse(data.images) : [],
  }
}

// 게시글 삭제

// 게시글 삭제
export async function deleteTradePost(id: number): Promise<void> {
  const token = getToken()

  if (!token) throw new Error('로그인이 필요합니다.')

  const response = await fetch(`${API_URL}/${id}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    const errorText = await response.text()
    let message = errorText

    try {
      const data = JSON.parse(errorText)
      message = data.message || errorText
    } catch {
      // 응답이 JSON이 아닌 경우 원문 사용
    }

    throw new Error(message || '게시글 삭제에 실패했습니다.')
  }
}
