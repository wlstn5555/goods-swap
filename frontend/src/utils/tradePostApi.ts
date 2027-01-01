
import { API_BASE_URL } from '../config/api'
import type { TradePost } from './tradePostStorage'
import { getToken } from './authStorage'

const API_URL = `${API_BASE_URL}/api/posts`

// 서버에서 내려오는 게시글 원본 (images는 JSON 문자열일 수 있다)
type RawTradePost = Omit<Partial<TradePost>, 'images'> & {
  id?: number | string
  images?: string[] | string | null
}

// 게시글 전체 조회
export async function fetchTradePosts(): Promise<TradePost[]> {
  const response = await fetch(API_URL)

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.message || '게시글을 불러오지 못했습니다.')
  }

  return data.map((post: RawTradePost) => ({
    ...post,
    id: Number(post.id),
    images:
      typeof post.images === 'string' && post.images
        ? JSON.parse(post.images)
        : Array.isArray(post.images)
          ? post.images
          : [],
    createdAt: post.createdAt,
  })) as TradePost[]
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

// 공통 응답 파싱 결과
type ParsedResponseBody = {
  ok: boolean
  status: number
  data: Record<string, unknown> | null
  text: string
}

// 응답을 텍스트로 먼저 읽고 JSON 파싱을 시도한다.
// 빈 본문(예: 401/403 무응답 본문)에서도 "Unexpected end of JSON input"이 나지 않게 한다.
async function readResponseBody(
  response: Response,
): Promise<ParsedResponseBody> {
  const text = await response.text()
  let data: Record<string, unknown> | null = null

  if (text.trim()) {
    try {
      const parsed: unknown = JSON.parse(text)

      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        data = parsed as Record<string, unknown>
      }
    } catch {
      // JSON이 아닌 응답은 원문만 사용한다.
      data = null
    }
  }

  return {
    ok: response.ok,
    status: response.status,
    data,
    text: text.trim(),
  }
}

function extractServerMessage(body: ParsedResponseBody): string {
  const message = body.data?.message
  return typeof message === 'string' ? message.trim() : ''
}

// 실패 응답을 사용자에게 보여 줄 한국어 메시지로 바꾼다.
function resolveErrorMessage(
  body: ParsedResponseBody,
  fallback: string,
): string {
  if (body.status === 401 || body.status === 403) {
    const serverMessage = extractServerMessage(body)

    // 서버가 권한 사유를 내려 준 경우(예: 본인 글만 삭제)는 그 문구를 우선한다.
    if (serverMessage) return serverMessage

    return '로그인이 만료됐어요. 다시 로그인해 주세요.'
  }

  return extractServerMessage(body) || body.text || fallback
}

function parsePostImages(images: unknown): string[] {
  if (Array.isArray(images)) return images as string[]

  if (typeof images === 'string' && images.trim()) {
    try {
      const parsed: unknown = JSON.parse(images)
      return Array.isArray(parsed) ? (parsed as string[]) : []
    } catch {
      return []
    }
  }

  return []
}

function toTradePost(data: Record<string, unknown> | null): TradePost {
  const post = data ?? {}

  return {
    ...(post as Partial<TradePost>),
    id: Number(post.id),
    images: parsePostImages(post.images),
  } as TradePost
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

  const body = await readResponseBody(response)

  if (!body.ok) {
    throw new Error(
      resolveErrorMessage(body, '게시글 등록에 실패했습니다.'),
    )
  }

  return toTradePost(body.data)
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

  const body = await readResponseBody(response)

  if (!body.ok) {
    throw new Error(
      resolveErrorMessage(body, '게시글 수정에 실패했습니다.'),
    )
  }

  return toTradePost(body.data)
}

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

  const body = await readResponseBody(response)

  if (!body.ok) {
    throw new Error(
      resolveErrorMessage(body, '게시글 삭제에 실패했습니다.'),
    )
  }
}
