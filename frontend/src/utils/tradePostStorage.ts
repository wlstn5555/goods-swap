
import { getCurrentUser } from './authStorage'

export type TradePost = {
  id: number
  userId?: number
  authorNickname?: string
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
  reportCount?: number
  moderationReason?: string | null
  moderatedAt?: string | null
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
