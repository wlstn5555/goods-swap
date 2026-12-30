
import { API_BASE_URL } from '../config/api'

export type User = {
  id: number
  nickname: string
  email: string
  passwordHash: string
  birthDate?: string
  createdAt: string
  profileImage?: string | null
  role?: string
  loginProvider?: string
}

export type CurrentUser = {
  id: number
  nickname: string
  email: string
  profileImage?: string | null
  role?: string
  loginProvider?: string
}

export type KakaoAuthUrl = {
  enabled: boolean
  authUrl: string
  message?: string
}

const USERS_KEY = 'goods-swap-users'
const CURRENT_USER_KEY = 'goods-swap-current-user'
const TOKEN_KEY = 'goods-swap-token'
const API_URL = `${API_BASE_URL}/api`

// JWT 토큰 관리
export function saveToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function removeToken(): void {
  localStorage.removeItem(TOKEN_KEY)
}

// 기존 로컬 회원 목록
function getUsers(): User[] {
  const saved = localStorage.getItem(USERS_KEY)

  if (!saved) return []

  try {
    return JSON.parse(saved) as User[]
  } catch {
    return []
  }
}

// 기존 비밀번호 해시 함수
async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder()
  const data = encoder.encode(password)
  const hash = await crypto.subtle.digest('SHA-256', data)

  return Array.from(new Uint8Array(hash))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

// 닉네임 중복 확인 (현재 로컬 회원 기준)
export function checkNicknameAvailable(
  nickname: string,
  excludeUserId?: number,
): boolean {
  const normalizedNickname = nickname.trim().toLowerCase()

  if (!normalizedNickname) return false

  return !getUsers().some(
    (user) =>
      user.id !== excludeUserId &&
      user.nickname.trim().toLowerCase() === normalizedNickname,
  )
}

// 이메일 중복 확인 (현재 로컬 회원 기준)
export function checkEmailAvailable(email: string): boolean {
  const normalizedEmail = email.trim().toLowerCase()

  if (!normalizedEmail) return false

  return !getUsers().some(
    (user) => user.email.trim().toLowerCase() === normalizedEmail,
  )
}

// 백엔드 회원가입
export async function signup(
  nickname: string,
  email: string,
  password: string,
  birthDate = '',
): Promise<void> {
  const normalizedNickname = nickname.trim()
  const normalizedEmail = email.trim().toLowerCase()

  if (!normalizedNickname || !normalizedEmail || !password) {
    throw new Error('모든 항목을 입력해 주세요.')
  }

  if (!birthDate) {
    throw new Error('생년월일을 입력해 주세요.')
  }

  const response = await fetch(`${API_URL}/users/signup`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      nickname: normalizedNickname,
      email: normalizedEmail,
      password,
      birthDate,
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.message || '회원가입에 실패했습니다.')
  }
}

// 백엔드 로그인
export async function login(
  email: string,
  password: string,
): Promise<CurrentUser> {
  const response = await fetch(`${API_URL}/users/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
      password,
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.message || '로그인에 실패했습니다.')
  }

  if (!data.token || !data.id || !data.nickname || !data.email) {
    throw new Error('서버 응답에 필요한 회원 정보가 없습니다.')
  }

  const currentUser: CurrentUser = {
    id: data.id,
    nickname: data.nickname,
    email: data.email,
    profileImage: null,
    role: data.role ?? 'USER',
    loginProvider: data.loginProvider ?? 'local',
  }

  saveToken(data.token)

  localStorage.setItem(
    CURRENT_USER_KEY,
    JSON.stringify(currentUser),
  )

  return currentUser
}

// 카카오 로그인 인가 URL 조회 (서버에 키가 없으면 enabled=false)
export async function fetchKakaoAuthUrlApi(
  redirectUri?: string,
): Promise<KakaoAuthUrl> {
  const query = redirectUri
    ? `?redirectUri=${encodeURIComponent(redirectUri)}`
    : ''

  const response = await fetch(`${API_URL}/auth/kakao/url${query}`, {
    method: 'GET',
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(data.message || '카카오 로그인 정보를 불러오지 못했습니다.')
  }

  return {
    enabled: Boolean(data.enabled),
    authUrl: typeof data.authUrl === 'string' ? data.authUrl : '',
    message: data.message,
  }
}

// 카카오 인가 코드 → 로그인/회원가입 후 기존 로그인과 동일하게 토큰·회원 저장
export async function kakaoLoginApi(
  code: string,
  redirectUri?: string,
): Promise<CurrentUser> {
  const response = await fetch(`${API_URL}/auth/kakao/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      code,
      redirectUri: redirectUri ?? '',
    }),
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(data.message || '카카오 로그인에 실패했습니다.')
  }

  if (!data.token || !data.id || !data.nickname || !data.email) {
    throw new Error('서버 응답에 필요한 회원 정보가 없습니다.')
  }

  const currentUser: CurrentUser = {
    id: data.id,
    nickname: data.nickname,
    email: data.email,
    profileImage: data.profileImage || null,
    role: data.role ?? 'USER',
    loginProvider: data.loginProvider ?? 'kakao',
  }

  saveToken(data.token)

  localStorage.setItem(
    CURRENT_USER_KEY,
    JSON.stringify(currentUser),
  )

  return currentUser
}

// 현재 로그인 사용자 확인
export function getCurrentUser(): CurrentUser | null {
  const saved = localStorage.getItem(CURRENT_USER_KEY)

  if (!saved) return null

  try {
    return JSON.parse(saved) as CurrentUser
  } catch {
    localStorage.removeItem(CURRENT_USER_KEY)
    removeToken()
    return null
  }
}

// 백엔드에서 로그인한 사용자 정보 가져오기
export async function fetchCurrentUser(): Promise<CurrentUser> {
  const token = getToken()

  if (!token) {
    throw new Error('로그인이 필요합니다.')
  }

  const response = await fetch(`${API_URL}/users/me`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  const data = await response.json()

  if (!response.ok) {
    if (response.status === 401) {
      logout()
    }

    throw new Error(data.message || '회원 정보를 불러오지 못했습니다.')
  }

  const currentUser: CurrentUser = {
    id: data.id,
    nickname: data.nickname,
    email: data.email,
    profileImage: data.profileImage || null,
    role: data.role ?? 'USER',
    loginProvider: data.loginProvider ?? 'local',
  }

  localStorage.setItem(
    CURRENT_USER_KEY,
    JSON.stringify(currentUser),
  )

  return currentUser
}

export async function updateProfile(
  nickname: string,
  profileImage: string | null,
): Promise<CurrentUser> {
  const token = getToken()

  if (!token) {
    throw new Error('로그인이 필요합니다.')
  }

  const response = await fetch(`${API_URL}/users/me/profile`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      nickname,
      profileImage,
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.message || '프로필 수정에 실패했습니다.')
  }

  const updatedUser: CurrentUser = {
    id: data.id,
    nickname: data.nickname,
    email: data.email,
    profileImage: data.profileImage || null,
    role: data.role ?? getCurrentUser()?.role ?? 'USER',
    loginProvider:
      data.loginProvider ?? getCurrentUser()?.loginProvider ?? 'local',
  }

  localStorage.setItem(
    CURRENT_USER_KEY,
    JSON.stringify(updatedUser),
  )

  window.dispatchEvent(new Event('goods-swap-profile-update'))

  return updatedUser
}

// 닉네임과 생년월일로 가입 이메일 찾기 (기존 로컬 방식)
export function findUserEmail(
  nickname: string,
  birthDate: string,
): string | null {
  const normalizedNickname = nickname.trim().toLowerCase()

  if (!normalizedNickname || !birthDate) return null

  const user = getUsers().find(
    (item) =>
      item.nickname.trim().toLowerCase() === normalizedNickname &&
      item.birthDate === birthDate,
  )

  if (!user) return null

  const [id, domain] = user.email.split('@')

  if (!domain) return null

  const maskedId =
    id.length <= 2
      ? `${id[0] ?? ''}*`
      : `${id.slice(0, 2)}${'*'.repeat(Math.min(id.length - 2, 6))}`

  return `${maskedId}@${domain}`
}

// 기존 로컬 비밀번호 재설정
export async function resetPassword(
  email: string,
  nickname: string,
  birthDate: string,
  newPassword: string,
): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase()
  const normalizedNickname = nickname.trim().toLowerCase()

  if (newPassword.length < 8) {
    throw new Error('비밀번호는 8자 이상 입력해 주세요.')
  }

  const users = getUsers()

  const user = users.find(
    (item) =>
      item.email.trim().toLowerCase() === normalizedEmail &&
      item.nickname.trim().toLowerCase() === normalizedNickname &&
      item.birthDate === birthDate,
  )

  if (!user) {
    throw new Error('가입 정보가 일치하지 않습니다.')
  }

  const passwordHash = await hashPassword(newPassword)

  const updatedUsers = users.map((item) =>
    item.id === user.id
      ? { ...item, passwordHash }
      : item,
  )

  localStorage.setItem(USERS_KEY, JSON.stringify(updatedUsers))
}

// 로그아웃
export function logout(): void {
  localStorage.removeItem(CURRENT_USER_KEY)
  removeToken()
}

// 회원 ID로 사용자 조회
export function getUserById(userId: number): CurrentUser | null {
  const currentUser = getCurrentUser()

  if (currentUser?.id === userId) {
    return currentUser
  }

  const user = getUsers().find((item) => item.id === userId)

  if (!user) return null

  return {
    id: user.id,
    nickname: user.nickname,
    email: user.email,
    profileImage: user.profileImage ?? null,
    role: user.role ?? 'USER',
  }
}

export async function deleteAccount(password: string): Promise<void> {
  const token = getToken()

  if (!token) {
    throw new Error('로그인이 필요합니다.')
  }

  const response = await fetch(`${API_URL}/users/me`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ password }),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.message || '회원 탈퇴에 실패했습니다.')
  }

  logout()
}

