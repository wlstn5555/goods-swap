import { useEffect, useRef, useState, type ReactElement } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  getCurrentUser,
  getDisplayAccountId,
  logout,
} from '../utils/authStorage'

function UserIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  )
}

function BellIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8" />
      <path d="M13.7 21a2 2 0 0 1-3.4 0" />
    </svg>
  )
}

function SwapIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="m17 2 4 4-4 4" />
      <path d="M3 11V9a3 3 0 0 1 3-3h15" />
      <path d="m7 22-4-4 4-4" />
      <path d="M21 13v2a3 3 0 0 1-3 3H3" />
    </svg>
  )
}

function BookIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
    </svg>
  )
}

function MailIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  )
}

function DocIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
      <path d="M14 2v6h6" />
      <path d="M8 13h8" />
      <path d="M8 17h5" />
    </svg>
  )
}

function LockIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  )
}

function ChevronRightIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="m9 6 6 6-6 6" />
    </svg>
  )
}

type SettingLinkItem = {
  title: string
  description: string
  to: string
  Icon: (props: { className?: string }) => ReactElement
}

const accountItems: SettingLinkItem[] = [
  {
    title: '프로필 · 오픈채팅 링크 관리',
    description: '닉네임 · 프로필 사진 · 카카오톡 오픈채팅 링크를 수정해요.',
    to: '/mypage',
    Icon: UserIcon,
  },
  {
    title: '키워드 알림 관리',
    description: '관심 키워드를 등록하고 받은 알림을 확인해요.',
    to: '/notifications',
    Icon: BellIcon,
  },
  {
    title: '교환 신청 · 매칭 관리',
    description: '주고받은 교환 신청과 매칭된 1:1 대화를 확인해요.',
    to: '/chats',
    Icon: SwapIcon,
  },
]

const supportItems: SettingLinkItem[] = [
  {
    title: '이용 가이드',
    description: 'GOODS SWAP을 처음부터 끝까지 가볍게 안내해요.',
    to: '/guide',
    Icon: BookIcon,
  },
  {
    title: '1:1 문의하기',
    description: '문의를 남기면 운영자가 확인 후 답변드려요.',
    to: '/inquiry',
    Icon: MailIcon,
  },
  {
    title: '이용약관',
    description: '서비스 이용 조건과 회원의 권리 · 의무를 확인해요.',
    to: '/terms',
    Icon: DocIcon,
  },
  {
    title: '개인정보처리방침',
    description: '어떤 정보를 최소한으로 받고 어떻게 보호하는지 안내해요.',
    to: '/privacy',
    Icon: LockIcon,
  },
]

function SettingLinkRow({ item }: { item: SettingLinkItem }) {
  const { title, description, to, Icon } = item

  return (
    <li>
      <Link
        to={to}
        className="flex items-center gap-3 px-4 py-4 transition hover:bg-[#FAF9FB] md:px-5"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#FCE8EF] text-[#D66A94]">
          <Icon className="h-5 w-5" />
        </span>

        <span className="min-w-0 flex-1">
          <span className="block break-keep text-sm font-bold text-[#1C1A1E]">
            {title}
          </span>
          <span className="mt-0.5 block break-keep text-xs leading-5 text-gray-500">
            {description}
          </span>
        </span>

        <ChevronRightIcon className="h-4 w-4 shrink-0 text-gray-300" />
      </Link>
    </li>
  )
}

function SettingsPage() {
  const navigate = useNavigate()
  const currentUser = getCurrentUser()
  const displayAccountId = getDisplayAccountId(currentUser)

  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false)
  const [logoutStatusMessage, setLogoutStatusMessage] = useState('')
  const logoutRedirectTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (logoutRedirectTimerRef.current !== null) {
        window.clearTimeout(logoutRedirectTimerRef.current)
      }
    }
  }, [])

  const openLogoutConfirm = () => {
    setLogoutStatusMessage('')
    setLogoutConfirmOpen(true)
  }

  const handleConfirmLogout = () => {
    logout()
    setLogoutConfirmOpen(false)
    setLogoutStatusMessage('로그아웃되었습니다. 홈으로 이동할게요.')
    logoutRedirectTimerRef.current = window.setTimeout(() => {
      navigate('/', { replace: true })
    }, 800)
  }

  return (
    <main className="min-h-screen bg-white text-[#1C1A1E]">
      <div className="mx-auto max-w-3xl px-4 pb-20 pt-8 md:px-6 md:pt-12">
        <header>
          <p className="text-xs font-bold tracking-[0.18em] text-[#D66A94]">
            SETTINGS
          </p>
          <h1 className="mt-2 break-keep text-2xl font-black tracking-tight md:text-3xl">
            설정
          </h1>
          <p className="mt-2 break-keep text-sm text-gray-500">
            계정과 교환 활동, 약관을 한곳에서 관리해요.
          </p>
        </header>

        <section className="mt-8 md:mt-10">
          <h2 className="px-1 text-sm font-extrabold tracking-tight text-[#1C1A1E]">
            계정 · 거래 설정
          </h2>

          {logoutStatusMessage && (
            <p
              role="status"
              className="mt-3 rounded-2xl border border-[#F3DCE6] bg-[#FDF4F8] px-4 py-3 text-xs font-semibold leading-5 text-[#D66A94]"
            >
              {logoutStatusMessage}
            </p>
          )}

          {currentUser ? (
            <>
              <div className="mt-3 flex items-center gap-3 rounded-2xl border border-gray-100 bg-[#FAF9FB] px-4 py-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#FCE8EF] text-[#D66A94]">
                  {currentUser.profileImage ? (
                    <img
                      src={currentUser.profileImage}
                      alt={`${currentUser.nickname} 프로필`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <UserIcon className="h-5 w-5" />
                  )}
                </span>

                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#1C1A1E]">
                    {currentUser.nickname}님
                  </p>
                  {displayAccountId && (
                    <p className="mt-0.5 truncate text-xs text-gray-500">
                      {currentUser.username
                        ? `아이디 ${displayAccountId}`
                        : displayAccountId}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-3 overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
                <ul className="divide-y divide-gray-100">
                  {accountItems.map((item) => (
                    <SettingLinkRow key={item.title} item={item} />
                  ))}

                  <li>
                    {logoutConfirmOpen ? (
                      <div className="bg-[#FDF4F8] px-4 py-4 md:px-5">
                        <p className="text-sm font-bold text-[#1C1A1E]">
                          정말 로그아웃할까요?
                        </p>
                        <p className="mt-1 break-keep text-xs leading-5 text-gray-500">
                          이 기기에서 로그아웃되고 홈으로 이동해요.
                        </p>

                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            onClick={() => setLogoutConfirmOpen(false)}
                            className="flex-1 rounded-full border border-gray-200 bg-white py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-[#FAF9FB]"
                          >
                            취소
                          </button>

                          <button
                            type="button"
                            onClick={handleConfirmLogout}
                            className="flex-1 rounded-full bg-[#D66A94] py-2.5 text-sm font-bold text-white transition hover:bg-[#C25C86]"
                          >
                            네, 로그아웃
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={openLogoutConfirm}
                        className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left text-sm font-bold text-gray-600 transition hover:bg-[#FAF9FB] hover:text-[#1C1A1E] md:px-5"
                      >
                        로그아웃
                        <ChevronRightIcon className="h-4 w-4 shrink-0 text-gray-300" />
                      </button>
                    )}
                  </li>
                </ul>
              </div>

              <p className="mt-3 break-keep px-1 text-xs leading-5 text-gray-500">
                푸시 알림 설정과 회원탈퇴는{' '}
                <Link
                  to="/mypage"
                  className="font-bold text-[#D66A94] transition hover:text-[#B8507A]"
                >
                  마이페이지
                </Link>
                에서 할 수 있어요.
              </p>
            </>
          ) : (
            <div className="mt-3 rounded-3xl border border-gray-100 bg-[#FAF9FB] px-5 py-8 text-center">
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FCE8EF] text-[#D66A94]">
                <UserIcon className="h-5 w-5" />
              </span>
              <p className="mt-3 break-keep text-sm font-bold text-[#1C1A1E]">
                로그인하면 계정 설정을 관리할 수 있어요.
              </p>
              <p className="mt-1 break-keep text-xs leading-5 text-gray-500">
                프로필 · 오픈채팅 링크, 키워드 알림, 교환 신청 · 매칭을 한곳에서
                확인해요.
              </p>
              <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center rounded-full bg-[#D66A94] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#C25C86]"
                >
                  로그인
                </Link>
                <Link
                  to="/signup"
                  className="inline-flex items-center justify-center rounded-full border border-[#E9C6D5] bg-white px-6 py-3 text-sm font-bold text-[#D66A94] transition hover:bg-[#FDF4F8]"
                >
                  회원가입
                </Link>
              </div>
            </div>
          )}
        </section>

        <section className="mt-8 md:mt-10">
          <h2 className="px-1 text-sm font-extrabold tracking-tight text-[#1C1A1E]">
            고객지원 · 약관
          </h2>

          <div className="mt-3 overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
            <ul className="divide-y divide-gray-100">
              {supportItems.map((item) => (
                <SettingLinkRow key={item.title} item={item} />
              ))}
            </ul>
          </div>
        </section>
      </div>
    </main>
  )
}

export default SettingsPage
