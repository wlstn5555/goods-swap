
import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { getCurrentUser } from '../utils/authStorage'
import { getUnreadMessageCount } from '../utils/chatStorage'

function BottomNav() {
  const location = useLocation()
  const currentUser = getCurrentUser()

  const [unreadCount, setUnreadCount] = useState(() =>
    currentUser ? getUnreadMessageCount(currentUser.id) : 0,
  )

  useEffect(() => {
    const refreshUnreadCount = () => {
      const user = getCurrentUser()

      setUnreadCount(
        user ? getUnreadMessageCount(user.id) : 0,
      )
    }

    refreshUnreadCount()

    window.addEventListener(
      'goods-swap-chat-update',
      refreshUnreadCount,
    )

    window.addEventListener('storage', refreshUnreadCount)

    return () => {
      window.removeEventListener(
        'goods-swap-chat-update',
        refreshUnreadCount,
      )

      window.removeEventListener('storage', refreshUnreadCount)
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
