import { API_BASE_URL } from '../config/api'
import { getToken } from './authStorage'

const API_URL = `${API_BASE_URL}/api/chats`

export type ChatMessage = {
  id: number
  applicationId: number
  senderId: number
  senderNickname: string
  content: string
  isRead?: boolean
  createdAt: string
}

export type ChatRoom = {
  applicationId: number
  postId: number
  postTitle: string
  partnerId: number | null
  partnerNickname: string
  partnerProfileImage: string | null
  lastMessage: string | null
  lastMessageSenderId: number | null
  lastMessageSenderNickname: string | null
  lastMessageAt: string | null
  applicationCreatedAt: string | null
  unreadCount: number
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

// 로그인 필요한 채팅 요청 공통 처리
async function authRequest<T>(
  url: string,
  options: RequestInit = {},
  fallback = '채팅 요청에 실패했습니다.',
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

  return parseResponse<T>(response, fallback)
}

// 내 채팅방 목록 (최근 메시지·안 읽음 개수 포함)
export async function fetchChatRoomsApi(): Promise<ChatRoom[]> {
  const data = await authRequest<ChatRoom[]>(
    `${API_URL}/rooms`,
    { method: 'GET' },
    '채팅방 목록을 불러오지 못했습니다.',
  )

  if (!Array.isArray(data)) return []

  return data.map((room) => ({
    ...room,
    applicationId: Number(room.applicationId),
    postId: Number(room.postId),
    partnerId: room.partnerId == null ? null : Number(room.partnerId),
    partnerNickname: room.partnerNickname ?? '교환 상대',
    partnerProfileImage: room.partnerProfileImage || null,
    lastMessage: room.lastMessage ?? null,
    lastMessageSenderId:
      room.lastMessageSenderId == null
        ? null
        : Number(room.lastMessageSenderId),
    lastMessageSenderNickname: room.lastMessageSenderNickname ?? null,
    lastMessageAt: room.lastMessageAt ?? null,
    applicationCreatedAt: room.applicationCreatedAt ?? null,
    unreadCount: Number(room.unreadCount ?? 0),
  }))
}

// 채팅방 메시지 목록 조회 (오래된 순)
export async function fetchChatMessagesApi(
  applicationId: number,
): Promise<ChatMessage[]> {
  const data = await authRequest<ChatMessage[]>(
    `${API_URL}/${applicationId}/messages`,
    { method: 'GET' },
    '채팅 메시지를 불러오지 못했습니다.',
  )

  return Array.isArray(data) ? data : []
}

// 메시지 전송
export async function sendChatMessageApi(
  applicationId: number,
  content: string,
): Promise<ChatMessage> {
  const message = await authRequest<ChatMessage>(
    `${API_URL}/${applicationId}/messages`,
    {
      method: 'POST',
      body: JSON.stringify({ content }),
    },
    '메시지 전송에 실패했습니다.',
  )

  window.dispatchEvent(new Event('goods-swap-chat-update'))

  return message
}

// 상대방 메시지 읽음 처리
export async function markChatReadApi(
  applicationId: number,
): Promise<void> {
  await authRequest<{ message?: string; updated?: number }>(
    `${API_URL}/${applicationId}/read`,
    { method: 'PUT' },
    '읽음 처리에 실패했습니다.',
  )

  window.dispatchEvent(new Event('goods-swap-chat-update'))
}
