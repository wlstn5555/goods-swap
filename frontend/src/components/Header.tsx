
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
    { name: '카테고리', path: '/category/chiikawa' },
  ]

  const handleLogout = () => {
    const confirmed = window.confirm('로그아웃하시겠어요?')

    if (!confirmed) return

    logout()
    setMenuOpen(false)

    alert('로그아웃되었습니다.')
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-50 border-b border-pink-100 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5">
        <Link
          to="/"
          className="text-2xl font-black tracking-tight text-[#E78BAE]"
        >
          GOODS SWAP <span className="text-base">♡</span>
        </Link>

        <nav className="hidden items-center gap-9 md:flex">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `text-sm font-bold transition ${
                  isActive
                    ? 'text-[#E78BAE]'
                    : 'text-[#51434A] hover:text-[#E78BAE]'
                }`
              }
            >
              {item.name}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {currentUser ? (
            <>
              <Link
                to="/notifications"
                className="relative flex h-10 w-10 items-center justify-center rounded-full bg-pink-50 text-xl transition hover:bg-pink-100"
                aria-label="알림"
              >
                🔔
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#E78BAE] px-1 text-xs font-bold text-white">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </Link>

              <Link
                to="/mypage"
                className="rounded-full px-4 py-2 text-sm font-bold text-[#51434A] transition hover:bg-pink-50 hover:text-[#E78BAE]"
              >
                👋 {currentUser.nickname}님
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="rounded-full border border-pink-200 px-5 py-2.5 text-sm font-bold text-[#51434A] transition hover:bg-pink-50"
              >
                로그아웃
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-full border border-pink-200 px-5 py-2.5 text-sm font-bold text-[#51434A] transition hover:bg-pink-50"
              >
                로그인
              </Link>

              <Link
                to="/signup"
                className="rounded-full bg-[#F5A8C7] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#E78BAE]"
              >
                회원가입
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-pink-50 text-xl text-[#E78BAE] md:hidden"
          aria-label="메뉴 열기"
          aria-expanded={menuOpen}
        >
          {menuOpen ? '✕' : '☰'}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-pink-100 bg-white px-5 py-5 md:hidden">
          <nav className="flex flex-col gap-5">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `text-sm font-bold ${
                    isActive ? 'text-[#E78BAE]' : 'text-[#51434A]'
                  }`
                }
              >
                {item.name}
              </NavLink>
            ))}

            <div className="border-t border-pink-100 pt-4">
              {currentUser ? (
                <div className="flex flex-col gap-4">
                  <Link
                    to="/notifications"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center justify-between rounded-xl bg-pink-50 p-4 text-sm font-bold text-[#51434A]"
                  >
                    <span>🔔 알림</span>
                    {unreadCount > 0 && (
                      <span className="rounded-full bg-[#E78BAE] px-2 py-1 text-xs text-white">
                        읽지 않은 알림 {unreadCount}개
                      </span>
                    )}
                  </Link>

                  <Link
                    to="/mypage"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-xl bg-pink-50 p-4 text-sm font-bold text-[#51434A]"
                  >
                    👋 {currentUser.nickname}님
                    <span className="float-right text-[#E78BAE]">
                      마이페이지 →
                    </span>
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full rounded-full border border-pink-200 py-3 text-center text-sm font-bold text-[#51434A]"
                  >
                    로그아웃
                  </button>
                </div>
              ) : (
                <div className="flex gap-3">
                  <Link
                    to="/login"
                    onClick={() => setMenuOpen(false)}
                    className="flex-1 rounded-full border border-pink-200 py-3 text-center text-sm font-bold"
                  >
                    로그인
                  </Link>

                  <Link
                    to="/signup"
                    onClick={() => setMenuOpen(false)}
                    className="flex-1 rounded-full bg-[#F5A8C7] py-3 text-center text-sm font-bold text-white"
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
