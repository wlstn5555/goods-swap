import { API_BASE_URL } from '../config/api'
import { getToken } from './authStorage'

const INQUIRY_URL = `${API_BASE_URL}/api/inquiries`
const ADMIN_INQUIRY_URL = `${API_BASE_URL}/api/admin/inquiries`

export type InquiryCategory =
  | 'ACCOUNT_FIND'
  | 'PASSWORD_RESET'
  | 'REPORT'
  | 'OTHER'

export type CreateInquiryInput = {
  category: InquiryCategory
  contact: string
  nickname?: string
  content: string
}

export type CreateInquiryResult = {
  id: number
  status: string
  message: string
}

export type AdminInquiry = {
  id: number
  category: string
  contact: string
  nickname: string | null
  content: string
  status: string
  userId: number | null
  createdAt: string
  resolvedAt: string | null
}

export type ResolveInquiryResult = {
  message: string
  id: number
  status: string
  resolvedAt: string | null
}

// 서버 오류 응답({ message })에서 안내 문구 추출
function extractErrorMessage(text: string, fallback: string): string {
  if (!text) return fallback

  try {
    const data = JSON.parse(text)
    return data.message || fallback
  } catch {
    // 일반 문자열 응답 처리
    return text || fallback
  }
}

// 1:1 문의 접수 (비로그인 허용, 로그인 상태면 토큰을 함께 보내 userId 저장)
export async function createInquiry(
  input: CreateInquiryInput,
): Promise<CreateInquiryResult> {
  const token = getToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(INQUIRY_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      category: input.category,
      contact: input.contact,
      nickname: input.nickname ?? '',
      content: input.content,
    }),
  })

  const text = await response.text()

  if (!response.ok) {
    throw new Error(
      extractErrorMessage(text, '문의 접수에 실패했어요. 잠시 후 다시 시도해 주세요.'),
    )
  }

  return text
    ? (JSON.parse(text) as CreateInquiryResult)
    : { id: 0, status: 'OPEN', message: '문의가 접수됐어요.' }
}

// 공통 관리자 API 요청 (JWT Bearer)
async function adminRequest<T>(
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
    throw new Error(extractErrorMessage(text, '관리자 요청에 실패했습니다.'))
  }

  return text ? (JSON.parse(text) as T) : (undefined as T)
}

// 관리자: 1:1 문의 전체 목록 조회 (최신순)
export async function fetchAdminInquiries(): Promise<AdminInquiry[]> {
  const data = await adminRequest<AdminInquiry[]>(ADMIN_INQUIRY_URL, {
    method: 'GET',
  })

  return Array.isArray(data) ? data : []
}

// 관리자: 1:1 문의 처리 완료
export async function resolveAdminInquiry(
  inquiryId: number,
): Promise<ResolveInquiryResult> {
  return adminRequest<ResolveInquiryResult>(
    `${ADMIN_INQUIRY_URL}/${inquiryId}/resolve`,
    { method: 'PATCH' },
  )
}
