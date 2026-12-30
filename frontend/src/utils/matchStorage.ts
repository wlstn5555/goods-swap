
import {
  finalizeApplicationsForMatch,
} from './applicationStorage'

export type TradeMatch = {
  postId: number
  applicationId: number
  createdAt: string
}

const STORAGE_KEY = 'goods-swap-matches'

// 저장된 매칭 전체 조회
export function getMatches(): TradeMatch[] {
  const saved = localStorage.getItem(STORAGE_KEY)

  if (!saved) return []

  try {
    return JSON.parse(saved) as TradeMatch[]
  } catch {
    return []
  }
}

// 특정 게시글의 매칭 조회
export function getMatchByPostId(
  postId: number,
): TradeMatch | undefined {
  return getMatches().find(
    (match) => match.postId === postId,
  )
}

// 신청자 선택 및 매칭 확정
export function confirmMatch(
  postId: number,
  applicationId: number,
): TradeMatch {
  const matches = getMatches()

  const existingMatch = matches.find(
    (match) => match.postId === postId,
  )

  if (existingMatch) {
    throw new Error('이미 매칭이 완료된 게시글입니다.')
  }

  const newMatch: TradeMatch = {
    postId,
    applicationId,
    createdAt: new Date().toISOString(),
  }

  // 신청 상태 변경
  finalizeApplicationsForMatch(postId, applicationId)

  // 매칭 정보 저장
  matches.push(newMatch)

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(matches),
  )

  return newMatch
}
