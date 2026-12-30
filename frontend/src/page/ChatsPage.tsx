
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { getCurrentUser, getUserById } from '../utils/authStorage'
import { getApplications } from '../utils/applicationStorage'
import { getMatches } from '../utils/matchStorage'
import { getTradePostById } from '../utils/tradePostStorage'

import {
  getMessagesByApplication,
  getUnreadMessageCountByApplication,
} from '../utils/chatStorage'

function formatChatTime(dateString: string) {
  const date = new Date(dateString)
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

  if (!currentUser) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-5 text-center">
        <p className="text-6xl">💬</p>

        <h2 className="mt-5 text-2xl font-black text-[#51434A]">
          로그인이 필요해요
        </h2>

        <p className="mt-2 text-sm text-gray-400">
          채팅을 이용하려면 먼저 로그인해 주세요.
        </p>

        <Link
          to="/login"
          className="mt-6 rounded-full bg-[#E78BAE] px-8 py-3 font-bold text-white"
        >
          로그인하기
        </Link>
      </div>
    )
  }

  const matches = getMatches()
  const applications = getApplications()

  const chatRooms = matches
    .map((match) => {
      const post = getTradePostById(match.postId)

      const application = applications.find(
        (item) => item.id === match.applicationId,
      )

      if (!post || !application) return null

      const isOwner = post.userId === currentUser.id
      const isApplicant = application.userId === currentUser.id

      if (!isOwner && !isApplicant) return null

      const messages = getMessagesByApplication(match.applicationId)
      const lastMessage = messages[messages.length - 1]

      const otherUserId = isOwner
        ? application.userId
        : post.userId

      const otherUser =
        typeof otherUserId === 'number'
          ? getUserById(otherUserId)
          : null

      const otherNickname = otherUser?.nickname ?? (
        isOwner
          ? application.nickname
          : post.authorNickname ?? '게시글 작성자'
      )

      const unreadCount = getUnreadMessageCountByApplication(
        currentUser.id,
        match.applicationId,
      )

      return {
        applicationId: match.applicationId,
        postTitle: post.title,
        otherNickname,
        profileImage: otherUser?.profileImage ?? null,
        lastMessage,
        unreadCount,
        createdAt: lastMessage?.createdAt ?? match.createdAt,
      }
    })
    .filter((room) => room !== null)
    .sort((a, b) => {
      if (a.unreadCount > 0 && b.unreadCount === 0) return -1
      if (a.unreadCount === 0 && b.unreadCount > 0) return 1

      return (
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
      )
    })

  void refreshKey

  return (
    <div className="mx-auto min-h-[70vh] max-w-4xl px-5 py-10">
      <div className="mb-8">
        <p className="text-sm font-bold text-[#E78BAE]">
          GOODS SWAP MESSAGE
        </p>

        <h1 className="mt-2 text-3xl font-black text-[#51434A]">
          채팅 💬
        </h1>

        <p className="mt-2 text-sm text-gray-400">
          매칭된 교환 상대와 대화해 보세요.
        </p>
      </div>

      {chatRooms.length === 0 ? (
        <div className="rounded-3xl border border-pink-100 bg-white px-5 py-20 text-center">
          <p className="text-6xl">💌</p>

          <h2 className="mt-5 text-lg font-black text-[#51434A]">
            아직 채팅방이 없어요
          </h2>

          <p className="mt-2 text-sm text-gray-400">
            교환 상대가 매칭되면 이곳에 채팅방이 생겨요.
          </p>

          <Link
            to="/"
            className="mt-6 inline-block rounded-full bg-[#E78BAE] px-7 py-3 text-sm font-bold text-white"
          >
            교환 상품 둘러보기
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-pink-100 bg-white">
          {chatRooms.map((room) => (
            <Link
              key={room.applicationId}
              to={`/chat/${room.applicationId}`}
              className="flex items-center gap-4 border-b border-pink-50 p-5 transition hover:bg-pink-50/60 last:border-b-0"
            >
              {room.profileImage ? (
                <img
                  src={room.profileImage}
                  alt={`${room.otherNickname} 프로필`}
                  className="h-14 w-14 shrink-0 rounded-full border border-pink-100 object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#FFF0F5] text-2xl">
                  🌸
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="truncate font-black text-[#51434A]">
                    {room.otherNickname}
                  </h3>

                  <span className="shrink-0 text-xs text-gray-400">
                    {formatChatTime(room.createdAt)}
                  </span>
                </div>

                <p className="mt-1 truncate text-xs font-medium text-[#E78BAE]">
                  {room.postTitle}
                </p>

                <p className="mt-1 truncate text-sm text-gray-400">
                  {room.lastMessage
                    ? `${room.lastMessage.senderNickname}: ${room.lastMessage.text}`
                    : '대화를 시작해 보세요!'}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {room.unreadCount > 0 && (
                  <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-[#E85D83] px-2 text-xs font-black text-white">
                    {room.unreadCount > 99
                      ? '99+'
                      : room.unreadCount}
                  </span>
                )}

                <span className="text-xl text-[#E78BAE]">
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
