import { useEffect, useState } from 'react'
import type { ReactElement } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { getCurrentUser } from '../utils/authStorage'
import { fetchChatRoomsApi } from '../utils/chatApi'

type NavIconProps = {
  active: boolean
  className?: string
}

function getIconStrokeWidth(active: boolean) {
  return active ? 2.1 : 1.75
}

function SwapConnectIcon({ active, className }: NavIconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={getIconStrokeWidth(active)}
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

function HomeIcon({ active, className }: NavIconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={getIconStrokeWidth(active)}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
      <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </svg>
  )
}

function UserIcon({ active, className }: NavIconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={getIconStrokeWidth(active)}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  )
}

type NavItem = {
  name: string
  path: string
  Icon: (props: NavIconProps) => ReactElement
  active: boolean
  badge: number
}

function BottomNav() {
  const location = useLocation()

  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    let cancelled = false

    const refreshUnreadCount = async () => {
      const user = getCurrentUser()

      if (!user) {
        if (!cancelled) {
          setUnreadCount(0)
        }
        return
      }

      try {
        const rooms = await fetchChatRoomsApi()

        if (!cancelled) {
          setUnreadCount(
            rooms.reduce(
              (total, room) => total + Number(room.unreadCount ?? 0),
              0,
            ),
          )
        }
      } catch {
        // 채팅방 목록을 불러오지 못하면 기존 배지 숫자를 유지한다.
      }
    }

    refreshUnreadCount()

    window.addEventListener(
      'goods-swap-chat-update',
      refreshUnreadCount,
    )

    window.addEventListener('storage', refreshUnreadCount)

    // 다른 기기에서 도착한 새 메시지도 배지에 반영되도록 주기적으로 갱신
    const intervalId = window.setInterval(refreshUnreadCount, 15000)

    return () => {
      cancelled = true
      window.removeEventListener(
        'goods-swap-chat-update',
        refreshUnreadCount,
      )
      window.removeEventListener('storage', refreshUnreadCount)
      window.clearInterval(intervalId)
    }
  }, [location.pathname])

  const isChatActive =
    location.pathname === '/chats' ||
    location.pathname.startsWith('/chat/')

  const isMyPageActive = location.pathname === '/mypage'

  const isHomeActive = !isChatActive && !isMyPageActive

  const items: NavItem[] = [
    {
      name: '교환 연결',
      path: '/chats',
      Icon: SwapConnectIcon,
      active: isChatActive,
      badge: unreadCount,
    },
    {
      name: '홈',
      path: '/',
      Icon: HomeIcon,
      active: isHomeActive,
      badge: 0,
    },
    {
      name: '마이페이지',
      path: '/mypage',
      Icon: UserIcon,
      active: isMyPageActive,
      badge: 0,
    },
  ]

  return (
    <nav
      aria-label="하단 내비게이션"
      className="fixed bottom-0 left-0 z-50 w-full border-t border-gray-100 bg-white/95 px-3 pb-[env(safe-area-inset-bottom)] pt-2 backdrop-blur md:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-3">
        {items.map((item) => {
          const Icon = item.Icon

          return (
            <NavLink
              key={item.path}
              to={item.path}
              aria-label={
                item.badge > 0
                  ? `${item.name}, 읽지 않은 메시지 ${item.badge}개`
                  : undefined
              }
              className={`flex flex-col items-center gap-1 py-2 text-xs font-bold transition ${
                item.active ? 'text-[#D66A94]' : 'text-gray-400'
              }`}
            >
              <span className="relative flex h-7 w-7 items-center justify-center">
                <Icon active={item.active} className="h-6 w-6" />

                {item.badge > 0 && (
                  <span className="absolute -right-2 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#D66A94] px-1 text-[10px] font-black leading-none text-white">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </span>

              <span>{item.name}</span>
            </NavLink>
          )
        })}
      </div>
    </nav>
  )
}

export default BottomNav
