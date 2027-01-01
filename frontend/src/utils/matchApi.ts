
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
}

export type MatchWithOpenChat = TradeMatch & {
  myOpenChatUrl?: string | null
  partnerOpenChatUrl?: string | null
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

// 신청 ID 기준 매칭 조회 (매칭 당사자 전용 오픈채팅 링크 포함)
// 로그인한 매칭 당사자만 조회할 수 있으며, 서버가 내/상대방 링크만 내려준다.
export async function fetchMatchByApplication(
  applicationId: number,
): Promise<MatchWithOpenChat | null> {
  const token = getToken()

  const response = await fetch(
    `${API_URL}/by-application/${applicationId}`,
    {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    },
  )

  if (response.status === 404) return null

  if (!response.ok) {
    let message = '매칭 정보를 불러오지 못했습니다.'

    try {
      const data = await response.json()
      message = data.message || message
    } catch {
      // 일반 문자열 응답 처리
    }

    throw new Error(message)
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

// 매칭 취소 (글 작성자 전용, 매칭 시각으로부터 1시간 경과 후)
// 성공하면 status가 'cancelled'로 바뀐 매칭을 돌려준다.
export async function cancelMatchApi(matchId: number): Promise<TradeMatch> {
  const token = getToken()

  const response = await fetch(`${API_URL}/${matchId}/cancel`, {
    method: 'PUT',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  })

  if (!response.ok) {
    let message = '매칭 취소에 실패했습니다.'

    try {
      const data = await response.json()
      message = data.message || message
    } catch {
      // 일반 문자열 응답 처리
    }

    throw new Error(message)
  }

  return response.json()
}
