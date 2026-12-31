
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { getCurrentUser } from '../utils/authStorage'
import { fetchChatRoomsApi, type ChatRoom } from '../utils/chatApi'

function formatChatTime(dateString?: string | null) {
  if (!dateString) return ''

  const date = new Date(dateString)

  if (Number.isNaN(date.getTime())) return ''

  const now = new Date()

  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()

  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)

  const isYesterday =
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate()

  if (isToday) {
    return date.toLocaleTimeString('ko-KR', {
      hour: 'numeric',
      minute: '2-digit',
    })
  }

  if (isYesterday) {
    return '어제'
  }

  return date.toLocaleDateString('ko-KR', {
    month: 'numeric',
    day: 'numeric',
  })
}

function ChatsPage() {
  const currentUser = getCurrentUser()
  const currentUserId = currentUser?.id

  const [chatRooms, setChatRooms] = useState<ChatRoom[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const refresh = () => {
      setRefreshKey((previous) => previous + 1)
    }

    window.addEventListener('goods-swap-chat-update', refresh)
    window.addEventListener('storage', refresh)
    window.addEventListener('goods-swap-profile-update', refresh)

    return () => {
      window.removeEventListener('goods-swap-chat-update', refresh)
      window.removeEventListener('storage', refresh)
      window.removeEventListener('goods-swap-profile-update', refresh)
    }
  }, [])

  useEffect(() => {
    if (currentUserId == null) return

    let cancelled = false

    const loadChatRooms = async () => {
      try {
        const rooms = await fetchChatRoomsApi()

        if (!cancelled) {
          setChatRooms(rooms)
        }
      } catch (error) {
        console.error('채팅방 목록 조회 실패:', error)

        if (!cancelled) {
          setChatRooms([])
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    loadChatRooms()

    // 다른 기기에서 보낸 새 메시지도 반영되도록 10초 간격으로 갱신
    const intervalId = window.setInterval(loadChatRooms, 10000)

    return () => {
      cancelled = true
      window.clearInterval(intervalId)
    }
  }, [currentUserId, refreshKey])

  if (!currentUser) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-5 text-center">
        <p className="text-6xl">💬</p>

        <h2 className="mt-5 text-2xl font-black text-[#1C1A1E]">
          로그인이 필요해요
        </h2>

        <p className="mt-2 text-sm text-gray-400">
          채팅을 이용하려면 먼저 로그인해 주세요.
        </p>

        <Link
          to="/login"
          className="mt-6 rounded-full bg-[#D66A94] px-8 py-3 font-bold text-white transition hover:bg-[#C25C86]"
        >
          로그인하기
        </Link>
      </div>
    )
  }

  const sortedRooms = [...chatRooms].sort((a, b) => {
    if (a.unreadCount > 0 && b.unreadCount === 0) return -1
    if (a.unreadCount === 0 && b.unreadCount > 0) return 1

    const aTime = new Date(
      a.lastMessageAt ?? a.applicationCreatedAt ?? 0,
    ).getTime()
    const bTime = new Date(
      b.lastMessageAt ?? b.applicationCreatedAt ?? 0,
    ).getTime()

    return bTime - aTime
  })

  return (
    <div className="mx-auto min-h-[70vh] max-w-4xl bg-white px-5 py-10 text-[#1C1A1E]">
      <div className="mb-8">
        <p className="text-xs font-bold tracking-[0.18em] text-[#D66A94] sm:text-sm">
          GOODS SWAP MESSAGE
        </p>

        <h1 className="mt-2 text-3xl font-black text-[#1C1A1E]">
          채팅 💬
        </h1>

        <p className="mt-2 text-sm text-gray-400">
          매칭된 교환 상대와 대화해 보세요.
        </p>
      </div>

      {isLoading ? (
        <div className="rounded-3xl border border-gray-100 bg-white px-5 py-20 text-center text-sm text-gray-500">
          채팅방 목록을 불러오는 중이에요...
        </div>
      ) : sortedRooms.length === 0 ? (
        <div className="rounded-3xl border border-gray-100 bg-white px-5 py-20 text-center">
          <p className="text-6xl">💌</p>

          <h2 className="mt-5 text-lg font-black text-[#1C1A1E]">
            아직 채팅방이 없어요
          </h2>

          <p className="mt-2 text-sm text-gray-400">
            교환 상대가 매칭되면 이곳에 채팅방이 생겨요.
          </p>

          <Link
            to="/"
            className="mt-6 inline-block rounded-full bg-[#D66A94] px-7 py-3 text-sm font-bold text-white transition hover:bg-[#C25C86]"
          >
            교환 상품 둘러보기
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-gray-100 bg-white">
          {sortedRooms.map((room) => (
            <Link
              key={room.applicationId}
              to={`/chat/${room.applicationId}`}
              className="flex items-center gap-4 border-b border-gray-100 p-5 transition hover:bg-[#FAF9FB] last:border-b-0"
            >
              {room.partnerProfileImage ? (
                <img
                  src={room.partnerProfileImage}
                  alt={`${room.partnerNickname} 프로필`}
                  className="h-14 w-14 shrink-0 rounded-full border border-gray-100 object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#FCE8EF] text-2xl">
                  🌸
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="truncate font-black text-[#1C1A1E]">
                    {room.partnerNickname}
                  </h3>

                  <span className="shrink-0 text-xs text-gray-400">
                    {formatChatTime(
                      room.lastMessageAt ?? room.applicationCreatedAt,
                    )}
                  </span>
                </div>

                <p className="mt-1 truncate text-xs font-medium text-[#D66A94]">
                  {room.postTitle}
                </p>

                <p className="mt-1 truncate text-sm text-gray-400">
                  {room.lastMessage
                    ? `${
                        room.lastMessageSenderNickname ??
                        room.partnerNickname
                      }: ${room.lastMessage}`
                    : '대화를 시작해 보세요!'}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {room.unreadCount > 0 && (
                  <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-[#D66A94] px-2 text-xs font-black text-white">
                    {room.unreadCount > 99
                      ? '99+'
                      : room.unreadCount}
                  </span>
                )}

                <span className="text-xl text-[#D66A94]">
                  ›
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

export default ChatsPage
