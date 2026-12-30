
import { getCurrentUser } from './authStorage'

export type TradePost = {
  id: number
  userId?: number
  authorNickname?: string
  // 서버가 users.profile_image 최신 값으로 채워 내려주는 작성자 프로필 사진
  authorProfileImage?: string | null
  title: string
  category: string
  condition: string
  wanted: string
  description: string
  tradeMethod: string
  shippingMethod: string | null
  location: string | null
  images: string[]
  createdAt: string
  // 운영 상태: active(정상) / hidden(숨김) / deleted(삭제)
  status?: string
  // 교환 완료 여부: 연결된 교환 매칭(trade_matches)이 completed이면 true
  tradeCompleted?: boolean
  // 실제 DB(trade_applications)에 저장된 교환 신청 건수 (서버가 게시글 응답에 채워 내려줌)
  applicationCount?: number
  reportCount?: number
  moderationReason?: string | null
  moderatedAt?: string | null
}

// 교환 완료된 게시글 여부 (서버가 내려주는 tradeCompleted 기준, status === 'completed'도 허용)
export function isTradeCompleted(
  post: Pick<TradePost, 'tradeCompleted' | 'status'>,
): boolean {
  return post.tradeCompleted === true || post.status === 'completed'
}

const STORAGE_KEY = 'goods-swap-posts'

export function getTradePosts(): TradePost[] {
  const saved = localStorage.getItem(STORAGE_KEY)

  if (!saved) return []

  try {
    return JSON.parse(saved) as TradePost[]
  } catch {
    return []
  }
}

export function saveTradePost(post: TradePost): void {
  const posts = getTradePosts()
  const currentUser = getCurrentUser()

  const newPost: TradePost = {
    ...post,
    userId: currentUser?.id,
    authorNickname: currentUser?.nickname,
  }

  posts.unshift(newPost)

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(posts),
  )
}

export function getTradePostById(id: number): TradePost | undefined {
  return getTradePosts().find((post) => post.id === id)
}

// 특정 회원이 작성한 게시글만 가져오기
export function getTradePostsByUser(userId: number): TradePost[] {
  return getTradePosts().filter(
    (post) => post.userId === userId,
  )
}
