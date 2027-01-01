
import { getCurrentUser } from './authStorage'

export type ApplicationStatus =
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'cancelled'

export type TradeApplication = {
  id: number
  postId: string
  userId?: number
  nickname: string
  item: string
  condition: string
  message: string
  date?: string
  createdAt?: string
  images?: string[] | string | null
  status?: ApplicationStatus
  // 서버가 users.profile_image 최신 값으로 채워 내려주는 신청자 프로필 사진
  profileImage?: string | null
}

const STORAGE_KEY = 'goods-swap-applications'

// 전체 신청 조회
export function getApplications(): TradeApplication[] {
  const saved = localStorage.getItem(STORAGE_KEY)

  if (!saved) return []

  try {
    return JSON.parse(saved) as TradeApplication[]
  } catch {
    return []
  }
}

// 신청 저장
export function saveApplication(
  application: TradeApplication,
): void {
  const applications = getApplications()
  const currentUser = getCurrentUser()

  const newApplication: TradeApplication = {
    ...application,
    userId: currentUser?.id,
    nickname: currentUser?.nickname ?? application.nickname,
    status: 'pending',
  }

  applications.push(newApplication)

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(applications),
  )
}

// 특정 게시글의 신청 조회
export function getApplicationsByPost(
  postId: string,
): TradeApplication[] {
  return getApplications().filter(
    (application) => application.postId === postId,
  )
}

// 특정 사용자의 신청 조회
export function getApplicationsByUser(
  userId: number,
): TradeApplication[] {
  return getApplications().filter(
    (application) => application.userId === userId,
  )
}

// 매칭 확정: 선택한 신청 수락, 나머지는 마감
export function finalizeApplicationsForMatch(
  postId: number,
  acceptedApplicationId: number,
): void {
  const applications = getApplications()

  const targetApplication = applications.find(
    (application) =>
      application.postId === String(postId) &&
      application.id === acceptedApplicationId,
  )

  if (!targetApplication) {
    throw new Error('선택한 신청을 찾을 수 없습니다.')
  }

  const updatedApplications = applications.map(
    (application) => {
      if (application.postId !== String(postId)) {
        return application
      }

      return {
        ...application,
        status:
          application.id === acceptedApplicationId
            ? 'accepted'
            : 'rejected',
      }
    },
  )

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(updatedApplications),
  )
}
