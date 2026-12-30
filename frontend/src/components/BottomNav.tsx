
import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { getCurrentUser } from '../utils/authStorage'
import { fetchChatRoomsApi } from '../utils/chatApi'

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

  const items = [
    {
      name: '채팅',
      path: '/chats',
      emoji: '💬',
      active: isChatActive,
      badge: unreadCount,
    },
    {
      name: '홈',
      path: '/',
      emoji: '🏠',
      active: isHomeActive,
      badge: 0,
    },
    {
      name: '마이페이지',
      path: '/mypage',
      emoji: '👤',
      active: isMyPageActive,
      badge: 0,
    },
  ]

  return (
    <nav className="fixed bottom-0 left-0 z-50 w-full border-t border-pink-100 bg-white/95 px-3 pb-[env(safe-area-inset-bottom)] pt-2 backdrop-blur-md md:hidden">
      <div className="mx-auto grid max-w-lg grid-cols-3">
        {items.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={`flex flex-col items-center gap-1 py-2 text-xs font-bold transition ${
              item.active ? 'text-[#E78BAE]' : 'text-gray-400'
            }`}
          >
            <span className="relative text-2xl">
              {item.emoji}

              {item.badge > 0 && (
                <span className="absolute -right-3 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-black text-white">
                  {item.badge > 99 ? '99+' : item.badge}
                </span>
              )}
            </span>

            <span>{item.name}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

export default BottomNav
