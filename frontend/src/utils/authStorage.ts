
import { API_BASE_URL } from '../config/api'

export type User = {
  id: number
  username?: string | null
  nickname: string
  email: string
  passwordHash: string
  birthDate?: string
  createdAt: string
  profileImage?: string | null
  openChatUrl?: string | null
  role?: string
}

export type CurrentUser = {
  id: number
  username?: string | null
  nickname: string
  email?: string | null
  profileImage?: string | null
  openChatUrl?: string | null
  role?: string
}

export type CheckAvailabilityResult = {
  available: boolean
  message: string
}

// 신규 회원 아이디 규칙: 영문 소문자·숫자·_·-, 4~20자
export const USERNAME_REGEX = /^[a-z0-9_-]{4,20}$/
export const USERNAME_RULE_MESSAGE =
  '아이디는 영문 소문자, 숫자, 밑줄(_), 하이픈(-)을 사용해 4~20자로 입력해 주세요.'

// 이메일을 받지 않는 신규 회원의 서버 내부 placeholder 이메일 도메인
const PLACEHOLDER_EMAIL_DOMAIN = '@id.goodsswap'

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

// 화면에 보여줄 계정 식별자: 아이디 → (기존 이메일 회원) 이메일 순서.
// 신규 회원의 내부 placeholder 이메일(@id.goodsswap)은 숨긴다.
export function getDisplayAccountId(
  user: Pick<CurrentUser, 'username' | 'email'> | null,
): string {
  if (!user) return ''

  if (user.username) return user.username

  const email = user.email ?? ''

  if (!email || email.toLowerCase().endsWith(PLACEHOLDER_EMAIL_DOMAIN)) {
    return ''
  }

  return email
}

// 아이디 중복 확인 (백엔드 DB 기준)
export async function checkUsernameApi(
  username: string,
): Promise<CheckAvailabilityResult> {
  const trimmed = username.trim().toLowerCase()

  if (!trimmed) {
    return { available: false, message: '아이디를 먼저 입력해 주세요.' }
  }

  if (!USERNAME_REGEX.test(trimmed)) {
    return { available: false, message: USERNAME_RULE_MESSAGE }
  }

  try {
    const response = await fetch(
      `${API_URL}/users/check-username?username=${encodeURIComponent(trimmed)}`,
    )
    const data = await response.json()

    if (!response.ok) {
      return {
        available: false,
        message: data.message || '아이디를 확인하지 못했습니다.',
      }
    }

    return {
      available: Boolean(data.available),
      message:
        data.message ||
        (data.available
          ? '사용할 수 있는 아이디입니다.'
          : '이미 사용 중인 아이디입니다.'),
    }
  } catch {
    return {
      available: false,
      message: '서버에 연결할 수 없어 아이디를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.',
    }
  }
}

// 닉네임 중복 확인 (백엔드 DB 기준)
export async function checkNicknameApi(
  nickname: string,
): Promise<CheckAvailabilityResult> {
  const trimmed = nickname.trim()

  if (!trimmed) {
    return { available: false, message: '닉네임을 먼저 입력해 주세요.' }
  }

  if (trimmed.length < 2 || trimmed.length > 15) {
    return {
      available: false,
      message: '닉네임은 2자 이상 15자 이하로 입력해 주세요.',
    }
  }

  try {
    const response = await fetch(
      `${API_URL}/users/check-nickname?nickname=${encodeURIComponent(trimmed)}`,
    )
    const data = await response.json()

    if (!response.ok) {
      return {
        available: false,
        message: data.message || '닉네임을 확인하지 못했습니다.',
      }
    }

    return {
      available: Boolean(data.available),
      message:
        data.message ||
        (data.available
          ? '사용할 수 있는 닉네임입니다.'
          : '이미 사용 중인 닉네임입니다.'),
    }
  } catch {
    return {
      available: false,
      message: '서버에 연결할 수 없어 닉네임을 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.',
    }
  }
}

// 백엔드 회원가입 (아이디 + 닉네임 + 비밀번호)
export async function signupApi(
  username: string,
  nickname: string,
  password: string,
): Promise<void> {
  const normalizedUsername = username.trim().toLowerCase()
  const normalizedNickname = nickname.trim()

  if (!normalizedUsername || !normalizedNickname || !password) {
    throw new Error('모든 항목을 입력해 주세요.')
  }

  const response = await fetch(`${API_URL}/users/signup`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      username: normalizedUsername,
      nickname: normalizedNickname,
      password,
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.message || '회원가입에 실패했습니다.')
  }
}

// 로그인 실패 안내 문구 (아이디/비밀번호 중 어느 쪽이 틀렸는지는 구분하지 않는다)
export const LOGIN_FAILED_MESSAGE =
  '아이디 또는 비밀번호가 올바르지 않습니다.'

export const LOGIN_SERVER_ERROR_MESSAGE =
  '서버에 연결할 수 없어요. 잠시 후 다시 시도해 주세요.'

type LoginResponseBody = {
  message?: unknown
  token?: string
  id?: number
  username?: string | null
  nickname?: string
  email?: string | null
  profileImage?: string | null
  openChatUrl?: string | null
  role?: string
}

// 응답 본문을 텍스트로 읽은 뒤 JSON이면 파싱한다.
// 빈 본문·502 HTML 같은 비JSON 응답에서도 JSON 파싱 예외가 새지 않게 한다.
async function readLoginResponse(
  response: Response,
): Promise<LoginResponseBody | null> {
  try {
    const text = await response.text()

    if (!text.trim()) return null

    const parsed: unknown = JSON.parse(text)

    return parsed !== null && typeof parsed === 'object'
      ? (parsed as LoginResponseBody)
      : null
  } catch {
    return null
  }
}

// 백엔드 로그인 (아이디 또는 기존 회원 이메일 + 비밀번호)
export async function loginApi(
  identifier: string,
  password: string,
): Promise<CurrentUser> {
  const trimmedIdentifier = identifier.trim()

  // 아이디는 소문자로, 기존 이메일 회원은 email 필드로 보내 하위 호환을 유지한다.
  const credentials = trimmedIdentifier.includes('@')
    ? { email: trimmedIdentifier.toLowerCase(), password }
    : { username: trimmedIdentifier.toLowerCase(), password }

  let response: Response

  try {
    response = await fetch(`${API_URL}/users/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(credentials),
    })
  } catch {
    throw new Error(LOGIN_SERVER_ERROR_MESSAGE)
  }

  const data = await readLoginResponse(response)
  const serverMessage =
    data && typeof data.message === 'string' ? data.message.trim() : ''

  if (!response.ok) {
    if (response.status >= 500) {
      throw new Error(LOGIN_SERVER_ERROR_MESSAGE)
    }

    if (response.status === 401 || response.status === 403) {
      throw new Error(serverMessage || LOGIN_FAILED_MESSAGE)
    }

    throw new Error(
      serverMessage || '로그인에 실패했어요. 잠시 후 다시 시도해 주세요.',
    )
  }

  if (!data) {
    throw new Error(LOGIN_SERVER_ERROR_MESSAGE)
  }

  if (!data.token || !data.id || !data.nickname) {
    throw new Error('서버 응답에 필요한 회원 정보가 없습니다.')
  }

  const currentUser: CurrentUser = {
    id: data.id,
    username: data.username ?? null,
    nickname: data.nickname,
    email: data.email ?? null,
    profileImage: data.profileImage || null,
    openChatUrl: data.openChatUrl || null,
    role: data.role ?? 'USER',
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
    username: data.username ?? null,
    nickname: data.nickname,
    email: data.email ?? null,
    profileImage: data.profileImage || null,
    openChatUrl: data.openChatUrl || null,
    role: data.role ?? 'USER',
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
  openChatUrl: string | null,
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
      openChatUrl,
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.message || '프로필 수정에 실패했습니다.')
  }

  const updatedUser: CurrentUser = {
    id: data.id,
    username: data.username ?? getCurrentUser()?.username ?? null,
    nickname: data.nickname,
    email: data.email ?? null,
    profileImage: data.profileImage || null,
    openChatUrl: data.openChatUrl || null,
    role: data.role ?? getCurrentUser()?.role ?? 'USER',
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
    username: user.username ?? null,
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
