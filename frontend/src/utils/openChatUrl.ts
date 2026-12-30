// 카카오톡 오픈채팅 링크 검증 유틸
// https://open.kakao.com/ 로 시작하는 HTTPS 주소만 허용한다.

export const OPEN_CHAT_URL_PREFIX = 'https://open.kakao.com/'

const OPEN_CHAT_URL_PATTERN = /^https:\/\/open\.kakao\.com\/[^\s"'<>\\]+$/

export const OPEN_CHAT_URL_MAX_LENGTH = 255

export const OPEN_CHAT_URL_INVALID_MESSAGE =
  '오픈채팅 링크는 https://open.kakao.com/ 로 시작하는 카카오톡 오픈채팅 주소만 등록할 수 있어요.'

// 입력값 검증: 빈 값(null)은 링크 삭제로 허용, 값이 있으면 형식 검증
export function validateOpenChatUrl(value: string): {
  ok: boolean
  normalized: string | null
  message?: string
} {
  const trimmed = value.trim()

  if (!trimmed) {
    return { ok: true, normalized: null }
  }

  if (trimmed.length > OPEN_CHAT_URL_MAX_LENGTH) {
    return {
      ok: false,
      normalized: null,
      message: '오픈채팅 링크는 255자 이하로 입력해 주세요.',
    }
  }

  if (!OPEN_CHAT_URL_PATTERN.test(trimmed)) {
    return {
      ok: false,
      normalized: null,
      message: OPEN_CHAT_URL_INVALID_MESSAGE,
    }
  }

  return { ok: true, normalized: trimmed }
}

// 서버 응답 등 외부에서 들어온 링크도 표시 전에 한 번 더 검증한다. (방어용)
export function sanitizeOpenChatUrl(
  value?: string | null,
): string | null {
  if (!value) return null

  const trimmed = value.trim()

  if (
    !trimmed ||
    trimmed.length > OPEN_CHAT_URL_MAX_LENGTH ||
    !OPEN_CHAT_URL_PATTERN.test(trimmed)
  ) {
    return null
  }

  return trimmed
}
