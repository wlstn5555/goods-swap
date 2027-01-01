// 서버(Railway 컨테이너)는 UTC 기준 LocalDateTime을 오프셋 없는 ISO 문자열로 내려준다.
// 예: "2026-12-30T16:48:33.506241" (UTC) → 실제 한국 시각은 2026-12-31 01:48이다.
// 브라우저의 new Date()는 오프셋 없는 문자열을 로컬 시각으로 해석하므로 9시간 어긋난다.
// 그래서 오프셋 없는 서버 문자열은 UTC(Z)로 해석한 뒤, 표시는 항상 Asia/Seoul 기준으로 통일한다.
export const KST_TIME_ZONE = 'Asia/Seoul'

const OFFSETLESS_SERVER_ISO =
  /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/

// 서버 문자열을 Date로 변환한다.
// - 오프셋이 없는 값(서버 LocalDateTime)은 UTC로 간주한다. (기존 DB 값도 UTC 기준이라 그대로 맞다)
// - Z나 +09:00처럼 오프셋이 이미 붙은 값(로컬 저장 데이터 등)은 그대로 해석한다.
// - 해석할 수 없으면 null을 돌려준다.
export function parseServerDate(value?: string | null): Date | null {
  if (!value) return null

  const trimmed = value.trim()

  if (!trimmed) return null

  const candidate = OFFSETLESS_SERVER_ISO.test(trimmed)
    ? `${trimmed.replace(' ', 'T')}Z`
    : trimmed

  const parsed = new Date(candidate)

  return Number.isNaN(parsed.getTime()) ? null : parsed
}

// 정렬·비교용 UTC 타임스탬프 (해석 불가면 0)
export function toServerTimestamp(value?: string | null): number {
  return parseServerDate(value)?.getTime() ?? 0
}

function getKstDateKey(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: KST_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)

  const pick = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? ''

  return `${pick('year')}-${pick('month')}-${pick('day')}`
}

// 2027년 1월 1일 오후 1:09
export function formatKstDateTime(
  value?: string | null,
  fallback = '',
): string {
  if (!value) return fallback

  const parsed = parseServerDate(value)

  if (!parsed) return value

  return parsed.toLocaleString('ko-KR', {
    timeZone: KST_TIME_ZONE,
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// 1월 1일 오후 1:09 (연도 없이)
export function formatKstMonthDayTime(
  value?: string | null,
  fallback = '',
): string {
  if (!value) return fallback

  const parsed = parseServerDate(value)

  if (!parsed) return value

  return parsed.toLocaleString('ko-KR', {
    timeZone: KST_TIME_ZONE,
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// 2027년 1월 1일
export function formatKstDate(value?: string | null, fallback = ''): string {
  if (!value) return fallback

  const parsed = parseServerDate(value)

  if (!parsed) return value

  return parsed.toLocaleDateString('ko-KR', {
    timeZone: KST_TIME_ZONE,
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

// 채팅 목록용: 한국 시간 기준 오늘이면 시각, 어제면 '어제', 그 전이면 날짜
export function formatKstChatTime(value?: string | null): string {
  if (!value) return ''

  const parsed = parseServerDate(value)

  if (!parsed) return ''

  const now = new Date()
  const dateKey = getKstDateKey(parsed)
  const todayKey = getKstDateKey(now)
  const yesterdayKey = getKstDateKey(
    new Date(now.getTime() - 24 * 60 * 60 * 1000),
  )

  if (dateKey === todayKey) {
    return parsed.toLocaleTimeString('ko-KR', {
      timeZone: KST_TIME_ZONE,
      hour: 'numeric',
      minute: '2-digit',
    })
  }

  if (dateKey === yesterdayKey) {
    return '어제'
  }

  return parsed.toLocaleDateString('ko-KR', {
    timeZone: KST_TIME_ZONE,
    month: 'numeric',
    day: 'numeric',
  })
}
