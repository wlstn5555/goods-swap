
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { getCurrentUser, logout } from '../utils/authStorage'
import {
  getUnreadNotificationCount,
} from '../utils/notificationStorage'

function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  // storage 이벤트(다른 탭의 변경) 때 다시 렌더링하기 위한 값
  const [, setRefreshTick] = useState(0)

  const location = useLocation()
  const navigate = useNavigate()
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')

  // 로그인·알림 정보는 localStorage에서 매 렌더링마다 읽는다.
  // (라우트 이동으로 다시 렌더링되므로 화면 이동 시 최신 상태로 갱신된다)
  const currentUser = getCurrentUser()
  const unreadCount = getUnreadNotificationCount()

  // 라우트가 바뀌면 모바일 메뉴를 닫는다.
  const [lastPathname, setLastPathname] = useState(location.pathname)

  if (lastPathname !== location.pathname) {
    setLastPathname(location.pathname)
    setMenuOpen(false)
  }

  useEffect(() => {
    const updateNotifications = () => {
      setRefreshTick((previous) => previous + 1)
    }

    window.addEventListener('storage', updateNotifications)

    return () => {
      window.removeEventListener('storage', updateNotifications)
    }
  }, [])

  const navItems = [
    { name: '홈', path: '/' },
    { name: '이용 가이드', path: '/guide' },
    { name: '1:1 문의', path: '/inquiry' },
    { name: '설정', path: '/settings' },
  ]

  useEffect(() => {
    if (!statusMessage) return

    const timer = window.setTimeout(() => setStatusMessage(''), 4000)

    return () => window.clearTimeout(timer)
  }, [statusMessage])

  const openLogoutConfirm = () => {
    setMenuOpen(false)
    setStatusMessage('')
    setLogoutConfirmOpen(true)
  }

  const handleLogout = () => {
    logout()
    setLogoutConfirmOpen(false)
    setStatusMessage('로그아웃되었습니다.')
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-50 border-b border-gray-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 md:px-6">
        <Link
          to="/"
          className="flex items-center gap-1.5 text-xl font-black tracking-tight text-[#1C1A1E]"
        >
          GOODS SWAP
          <span
            aria-hidden="true"
            className="mt-0.5 inline-block h-1.5 w-1.5 rounded-full bg-[#E78BAE]"
          />
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `border-b-2 pb-0.5 text-sm font-bold transition ${
                  isActive
                    ? 'border-[#D66A94] text-[#1C1A1E]'
                    : 'border-transparent text-gray-500 hover:text-[#1C1A1E]'
                }`
              }
            >
              {item.name}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {currentUser ? (
            <>
              <Link
                to="/notifications"
                className="relative flex h-9 w-9 items-center justify-center rounded-full text-lg text-gray-500 transition hover:bg-[#FAF9FB] hover:text-[#1C1A1E]"
                aria-label="알림"
              >
                🔔
                {unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#D66A94] px-1 text-xs font-bold text-white">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </Link>

              <Link
                to="/mypage"
                className="rounded-full px-3 py-2 text-sm font-semibold text-gray-600 transition hover:text-[#1C1A1E]"
              >
                {currentUser.nickname}님
              </Link>

              <button
                type="button"
                onClick={openLogoutConfirm}
                className="rounded-full border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 transition hover:border-gray-300 hover:text-[#1C1A1E]"
              >
                로그아웃
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-full border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 transition hover:border-gray-300 hover:text-[#1C1A1E]"
              >
                로그인
              </Link>

              <Link
                to="/signup"
                className="rounded-full bg-[#D66A94] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#C25C86]"
              >
                회원가입
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          className="flex h-10 w-10 items-center justify-center rounded-full text-xl text-[#1C1A1E] transition hover:bg-[#FAF9FB] md:hidden"
          aria-label="메뉴 열기"
          aria-expanded={menuOpen}
        >
          {menuOpen ? '✕' : '☰'}
        </button>
      </div>

      {logoutConfirmOpen && (
        <div className="border-t border-[#F3DCE6] bg-[#FDF4F8]">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between md:px-6">
            <p className="break-keep text-sm font-bold text-[#1C1A1E]">
              정말 로그아웃할까요?
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setLogoutConfirmOpen(false)}
                className="flex-1 rounded-full border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-600 transition hover:bg-[#FAF9FB] sm:flex-none"
              >
                취소
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="flex-1 rounded-full bg-[#D66A94] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#C25C86] sm:flex-none"
              >
                네, 로그아웃
              </button>
            </div>
          </div>
        </div>
      )}

      {statusMessage && (
        <div className="border-t border-[#F3DCE6] bg-[#FDF4F8]">
          <p
            role="status"
            className="mx-auto max-w-7xl px-4 py-2.5 text-xs font-semibold text-[#D66A94] md:px-6"
          >
            {statusMessage}
          </p>
        </div>
      )}

      {menuOpen && (
        <div className="border-t border-gray-100 bg-white px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-4">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `text-sm font-bold ${
                    isActive ? 'text-[#D66A94]' : 'text-gray-600'
                  }`
                }
              >
                {item.name}
              </NavLink>
            ))}

            <div className="border-t border-gray-100 pt-4">
              {currentUser ? (
                <div className="flex flex-col gap-3">
                  <Link
                    to="/notifications"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center justify-between rounded-xl bg-[#FAF9FB] p-4 text-sm font-bold text-[#1C1A1E]"
                  >
                    <span>알림</span>
                    {unreadCount > 0 && (
                      <span className="rounded-full bg-[#D66A94] px-2 py-1 text-xs text-white">
                        읽지 않은 알림 {unreadCount}개
                      </span>
                    )}
                  </Link>

                  <Link
                    to="/mypage"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-xl bg-[#FAF9FB] p-4 text-sm font-bold text-[#1C1A1E]"
                  >
                    {currentUser.nickname}님
                    <span className="float-right text-[#D66A94]">
                      마이페이지 →
                    </span>
                  </Link>

                  <button
                    type="button"
                    onClick={openLogoutConfirm}
                    className="w-full rounded-full border border-gray-200 py-3 text-center text-sm font-semibold text-gray-600"
                  >
                    로그아웃
                  </button>
                </div>
              ) : (
                <div className="flex gap-3">
                  <Link
                    to="/login"
                    onClick={() => setMenuOpen(false)}
                    className="flex-1 rounded-full border border-gray-200 py-3 text-center text-sm font-semibold text-gray-600"
                  >
                    로그인
                  </Link>

                  <Link
                    to="/signup"
                    onClick={() => setMenuOpen(false)}
                    className="flex-1 rounded-full bg-[#D66A94] py-3 text-center text-sm font-bold text-white"
                  >
                    회원가입
                  </Link>
                </div>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}

export default Header
