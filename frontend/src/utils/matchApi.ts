
import { API_BASE_URL } from '../config/api'
import { getToken } from './authStorage'

const API_URL = `${API_BASE_URL}/api/matches`

export type TradeMatch = {
  id: number
  postId: number
  applicationId: number
  createdAt: string
  status?: string | null
  completedAt?: string | null
  ownerTrackingCarrier?: string | null
  ownerTrackingNumber?: string | null
  applicantTrackingCarrier?: string | null
  applicantTrackingNumber?: string | null
}

// 매칭 확정
export async function confirmMatchApi(
  postId: number,
  applicationId: number,
): Promise<TradeMatch> {
  const token = getToken()

  const response = await fetch(
    `${API_URL}/post/${postId}/confirm/${applicationId}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    },
  )

  if (!response.ok) {
    const message = await response.text()
    throw new Error(message || '매칭 처리에 실패했습니다.')
  }

  return response.json()
}

// 게시글 매칭 조회
export async function fetchMatchByPost(
  postId: number,
): Promise<TradeMatch | null> {
  const token = getToken()

  const response = await fetch(
    `${API_URL}/post/${postId}`,
    {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    },
  )

  if (response.status === 404) return null

  if (!response.ok) {
    throw new Error('매칭 정보를 불러오지 못했습니다.')
  }

  return response.json()
}
