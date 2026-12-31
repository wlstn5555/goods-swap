
import { API_BASE_URL } from '../config/api'
import { getToken } from './authStorage'
import type { TradePost } from './tradePostStorage'

const BASE_URL = `${API_BASE_URL}/api`
const SHOP_URL = `${BASE_URL}/shops`
const REVIEW_URL = `${BASE_URL}/reviews`
const MATCH_URL = `${BASE_URL}/matches`

export type TradeReview = {
  id: number
  matchId: number
  postId: number
  reviewerId: number
  reviewerNickname: string
  targetUserId: number
  rating: number
  content: string
  createdAt: string
}

export type UserShop = {
  userId: number
  nickname: string
  profileImage: string | null
  posts: TradePost[]
  reviews: TradeReview[]
  reviewCount: number
  averageRating: number
  completedTradeCount: number
  trustBadge: string
}

export type MatchTrackingPayload = {
  carrier: string
  trackingNumber: string
}

export type ReviewPayload = {
  rating: number
  content: string
}

export type MyReviewStatus = {
  matchId: number
  reviewed: boolean
  review: TradeReview | null
}

export type TradeMatchDetail = {
  id: number
  postId: number
  applicationId: number
  status: string | null
  completedAt: string | null
  ownerTrackingCarrier: string | null
  ownerTrackingNumber: string | null
  applicantTrackingCarrier: string | null
  applicantTrackingNumber: string | null
  createdAt: string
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

type RawPost = Omit<Partial<TradePost>, 'images'> & {
  id?: number | string
  images?: string[] | string | null
}

type RawShopResponse = {
  userId?: number | string
  nickname?: string
  profileImage?: string | null
  posts?: RawPost[]
  reviews?: TradeReview[]
  reviewCount?: number
  averageRating?: number
  completedTradeCount?: number
  trustBadge?: string
}

function parsePost(post: RawPost): TradePost {
  let images: string[] = []

  if (Array.isArray(post.images)) {
    images = post.images
  } else if (typeof post.images === 'string' && post.images) {
    try {
      const parsed = JSON.parse(post.images)

      if (Array.isArray(parsed)) {
        images = parsed
      }
    } catch {
      images = []
    }
  }

  return {
    ...post,
    id: Number(post.id),
    images,
  } as TradePost
}

// 로그인 필요한 요청 공통 처리
async function authRequest<T>(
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

  return parseResponse<T>(response, '요청 처리에 실패했습니다.')
}

// 교환터(유저 공개 프로필) 조회 (비로그인 허용)
export async function fetchUserShopApi(
  userId: number,
): Promise<UserShop> {
  const response = await fetch(`${SHOP_URL}/${userId}`, {
    method: 'GET',
  })

  const data = await parseResponse<RawShopResponse>(
    response,
    '교환터를 불러오지 못했습니다.',
  )

  return {
    userId: Number(data.userId),
    nickname: data.nickname ?? 'GOODS SWAP 회원',
    profileImage: data.profileImage || null,
    posts: Array.isArray(data.posts) ? data.posts.map(parsePost) : [],
    reviews: Array.isArray(data.reviews) ? data.reviews : [],
    reviewCount: Number(data.reviewCount ?? 0),
    averageRating: Number(data.averageRating ?? 0),
    completedTradeCount: Number(data.completedTradeCount ?? 0),
    trustBadge: data.trustBadge ?? '새싹 교환러',
  }
}

// 교환 후기 작성 (JWT 필수)
export async function submitReviewApi(
  matchId: number,
  payload: ReviewPayload,
): Promise<TradeReview> {
  return authRequest<TradeReview>(`${REVIEW_URL}/match/${matchId}`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

// 내가 이 매칭에 후기를 작성했는지 확인 (JWT 필수)
export async function fetchMyReviewStatusApi(
  matchId: number,
): Promise<MyReviewStatus> {
  return authRequest<MyReviewStatus>(
    `${REVIEW_URL}/match/${matchId}/me`,
    { method: 'GET' },
  )
}

// 운송장 정보 저장/수정 (JWT 필수)
export async function updateTrackingApi(
  matchId: number,
  payload: MatchTrackingPayload,
): Promise<TradeMatchDetail> {
  return authRequest<TradeMatchDetail>(
    `${MATCH_URL}/${matchId}/tracking`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
  )
}

// 거래 완료 처리 (JWT 필수)
export async function completeMatchApi(
  matchId: number,
): Promise<TradeMatchDetail> {
  return authRequest<TradeMatchDetail>(
    `${MATCH_URL}/${matchId}/complete`,
    { method: 'PUT' },
  )
}
