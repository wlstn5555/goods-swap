
import { getCurrentUser } from './authStorage'
import { getTradePostById } from './tradePostStorage'
import { createNotification } from './notificationStorage'

const STORAGE_KEY = 'goods-swap-jjim'

type JjimData = Record<string, number[]>

// 전체 회원의 찜 데이터 가져오기
function getJjimData(): JjimData {
  const saved = localStorage.getItem(STORAGE_KEY)

  if (!saved) return {}

  try {
    return JSON.parse(saved) as JjimData
  } catch {
    return {}
  }
}

// 현재 로그인한 회원의 찜 목록 가져오기
export function getJjimPostIds(): number[] {
  const user = getCurrentUser()

  if (!user) return []

  const jjimData = getJjimData()

  return jjimData[String(user.id)] ?? []
}

// 특정 게시글을 찜했는지 확인
export function isJjim(postId: number): boolean {
  return getJjimPostIds().includes(postId)
}

// 찜하기 또는 찜 취소
export function toggleJjim(postId: number): boolean {
  const user = getCurrentUser()

  if (!user) {
    throw new Error('로그인이 필요합니다.')
  }

  const jjimData = getJjimData()
  const userId = String(user.id)
  const userJjim = jjimData[userId] ?? []

  const alreadyJjim = userJjim.includes(postId)

  jjimData[userId] = alreadyJjim
    ? userJjim.filter((id) => id !== postId)
    : [...userJjim, postId]

  localStorage.setItem(STORAGE_KEY, JSON.stringify(jjimData))

  // 새로 찜한 경우에만 게시글 작성자에게 익명 알림
  if (!alreadyJjim) {
    const post = getTradePostById(postId)

    if (post?.userId && post.userId !== user.id) {
      createNotification({
        userId: post.userId,
        type: 'new_jjim',
        title: '새로운 찜 알림',
        message: '누군가 회원님의 게시글을 찜했어요!',
        link: `/product/${postId}`,
      })
    }
  }

  return !alreadyJjim
}

// 특정 게시글 찜 취소
export function removeJjim(postId: number): void {
  const user = getCurrentUser()

  if (!user) return

  const jjimData = getJjimData()
  const userId = String(user.id)

  jjimData[userId] = (jjimData[userId] ?? []).filter(
    (id) => id !== postId,
  )

  localStorage.setItem(STORAGE_KEY, JSON.stringify(jjimData))
}
