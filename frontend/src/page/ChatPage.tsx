
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { fetchApplicationForChat } from '../utils/applicationApi'
import { fetchTradePost } from '../utils/tradePostApi'
import { fetchMatchByPost } from '../utils/matchApi'

import type { TradeApplication } from '../utils/applicationStorage'
import type { TradePost } from '../utils/tradePostStorage'

import { getCurrentUser, getUserById } from '../utils/authStorage'

import {
  getMessagesByApplication,
  saveChatMessage,
  markChatAsRead,
  type ChatMessage,
} from '../utils/chatStorage'

import { createNotification } from '../utils/notificationStorage'

function ChatPage() {
  const { chatId } = useParams()
  const navigate = useNavigate()

  const applicationId = Number(chatId)
  const currentUser = getCurrentUser()

  const [matchedApplication, setMatchedApplication] =
    useState<TradeApplication | null>(null)

  const [post, setPost] = useState<TradePost | null>(null)
  const [loading, setLoading] = useState(true)
  const [accessError, setAccessError] = useState(false)

  const [message, setMessage] = useState('')

  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    getMessagesByApplication(applicationId),
  )

  const [otherUserId, setOtherUserId] = useState<number | undefined>()

  const isOwner =
    !!currentUser &&
    !!post &&
    post.userId === currentUser.id

  const isApplicant =
    !!currentUser &&
    !!matchedApplication &&
    matchedApplication.userId === currentUser.id

  const canAccess =
    !!currentUser &&
    !!matchedApplication &&
    !!post &&
    (isOwner || isApplicant)

  const otherNickname = isOwner
    ? matchedApplication?.nickname
    : post?.authorNickname ?? '교환 상대'

  const otherUser =
    typeof otherUserId === 'number'
      ? getUserById(otherUserId)
      : null

  // DB에서 채팅방 정보 불러오기
  useEffect(() => {
    const loadChatRoom = async () => {
      if (!currentUser) return

      if (!Number.isInteger(applicationId) || applicationId <= 0) {
        setAccessError(true)
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        setAccessError(false)

        const application =
          await fetchApplicationForChat(applicationId)

        const postId = Number(application.postId)

        const [postData, matchData] = await Promise.all([
          fetchTradePost(postId),
          fetchMatchByPost(postId),
        ])

        if (
          application.status !== 'accepted' ||
          !matchData ||
          Number(matchData.applicationId) !== applicationId
        ) {
          throw new Error('매칭 정보를 확인할 수 없습니다.')
        }

        const owner = postData.userId === currentUser.id
        const applicant = application.userId === currentUser.id

        if (!owner && !applicant) {
          throw new Error('채팅방 접근 권한이 없습니다.')
        }

        setMatchedApplication(application)
        setPost(postData)

        setOtherUserId(
          owner
            ? application.userId
            : postData.userId,
        )

        setMessages(getMessagesByApplication(applicationId))
      } catch (error) {
        console.error('채팅방 조회 실패:', error)
        setAccessError(true)
      } finally {
        setLoading(false)
      }
    }

    loadChatRoom()
  }, [applicationId, currentUser?.id])

  // 로그인 확인
  useEffect(() => {
    if (!currentUser) {
      alert('로그인이 필요한 서비스입니다.')
      navigate('/login')
    }
  }, [currentUser?.id, navigate])

  // 채팅 읽음 처리
  useEffect(() => {
    if (currentUser && canAccess) {
      markChatAsRead(currentUser.id, applicationId)
    }
  }, [currentUser?.id, applicationId, messages.length, canAccess])

  // 새 메시지 갱신
  useEffect(() => {
    const refreshMessages = () => {
      setMessages(getMessagesByApplication(applicationId))
    }

    window.addEventListener('goods-swap-chat-update', refreshMessages)
    window.addEventListener('storage', refreshMessages)

    return () => {
      window.removeEventListener('goods-swap-chat-update', refreshMessages)
      window.removeEventListener('storage', refreshMessages)
    }
  }, [applicationId])

  // 메시지 전송
  const handleSend = () => {
    if (!message.trim()) return

    if (!canAccess || !currentUser || !matchedApplication) {
      alert('채팅 권한이 없습니다.')
      return
    }

    const newMessage = saveChatMessage({
      applicationId,
      senderId: currentUser.id,
      senderNickname: currentUser.nickname,
      text: message.trim(),
    })

    setMessages(getMessagesByApplication(applicationId))
    setMessage('')

    if (typeof otherUserId === 'number') {
      createNotification({
        userId: otherUserId,
        type: 'new_message',
        title: '💬 새로운 메시지가 도착했어요!',
        message: `${currentUser.nickname}님이 메시지를 보냈어요: ${newMessage.text}`,
        link: `/chat/${applicationId}`,
      })
    }
  }

  const getTime = (date: string) => {
    return new Date(date).toLocaleTimeString('ko-KR', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const ProfileImage = ({
    image,
    nickname,
  }: {
    image?: string | null
    nickname: string
  }) => {
    if (image) {
      return (
        <img
          src={image}
          alt={`${nickname} 프로필`}
          className="h-9 w-9 shrink-0 rounded-full border border-pink-100 object-cover"
        />
      )
    }

    return (
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-pink-100 text-lg">
        🌸
      </div>
    )
  }

  if (!currentUser) return null

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-sm text-gray-400">
        채팅방을 불러오는 중이에요...
      </div>
    )
  }

  if (accessError || !canAccess || !matchedApplication || !post) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-5 py-10 text-center">
        <p className="text-5xl">💬</p>

        <h2 className="mt-5 text-xl font-black text-[#51434A]">
          채팅방을 열 수 없어요.
        </h2>

        <p className="mt-2 text-sm text-gray-400">
          채팅방 접근 권한이나 매칭 정보를 확인해 주세요.
        </p>

        <Link
          to="/chats"
          className="mt-6 rounded-full bg-[#E78BAE] px-7 py-3 font-bold text-white"
        >
          채팅 목록으로
        </Link>
      </div>
    )
  }

  return (
    <div className="flex min-h-[70vh] flex-col bg-[#FFF9F7]">
      <header className="sticky top-0 z-10 border-b border-pink-100 bg-white px-4 py-4">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <Link to="/chats" className="text-xl text-gray-500">
            ←
          </Link>

          <ProfileImage
            image={otherUser?.profileImage}
            nickname={otherNickname ?? '교환 상대'}
          />

          <div className="min-w-0 flex-1">
            <h1 className="truncate font-bold text-[#493C42]">
              {otherNickname}
            </h1>

            <p className="text-xs text-pink-400">
              GOODS SWAP 교환 채팅
            </p>
          </div>

          <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-600">
            매칭 완료
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-3 py-5 sm:px-4">
        <section className="mb-5 rounded-2xl border border-pink-100 bg-white p-4 sm:p-5">
          <p className="text-xs text-gray-400">
            매칭된 교환 신청 정보
          </p>

          <h2 className="mt-3 font-bold text-[#493C42]">
            🎁 {matchedApplication.item}
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            상품 상태: {matchedApplication.condition}
          </p>

          <div className="mt-4 rounded-xl bg-pink-50 p-4">
            <p className="text-xs font-semibold text-pink-500">
              신청자가 남긴 메시지
            </p>

            <p className="mt-2 text-sm leading-6 text-gray-600">
              {matchedApplication.message}
            </p>
          </div>

          <p className="mt-3 text-right text-xs text-gray-400">
            신청일: {matchedApplication.date}
          </p>
        </section>

        <section className="mb-4 flex-1 space-y-4 rounded-2xl bg-[#FFF1F3] p-3 sm:p-5">
          <div className="py-2 text-center">
            <span className="rounded-full bg-white px-4 py-2 text-xs text-gray-400">
              교환 상대와 안전하게 대화해 보세요 💌
            </span>
          </div>

          {messages.length === 0 ? (
            <div className="py-12 text-center">
              <div className="text-4xl">💌</div>

              <p className="mt-4 text-sm font-semibold text-[#493C42]">
                교환 상대와 첫 대화를 시작해 보세요!
              </p>

              <p className="mt-2 text-xs text-gray-400">
                굿즈 상태와 배송 방법을 이야기해 보세요.
              </p>
            </div>
          ) : (
            messages.map((item) => {
              const isMine = item.senderId === currentUser.id
              const sender = getUserById(item.senderId)

              const senderNickname =
                sender?.nickname ?? item.senderNickname

              return (
                <div
                  key={item.id}
                  className={`flex items-end gap-2 ${
                    isMine ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {!isMine && (
                    <ProfileImage
                      image={sender?.profileImage}
                      nickname={senderNickname}
                    />
                  )}

                  <div className="max-w-[80%] sm:max-w-[75%]">
                    {!isMine && (
                      <p className="mb-1 ml-1 text-xs text-gray-500">
                        {senderNickname}
                      </p>
                    )}

                    <div
                      className={`whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm leading-6 ${
                        isMine
                          ? 'rounded-br-sm bg-pink-400 text-white'
                          : 'rounded-bl-sm bg-white text-[#493C42]'
                      }`}
                    >
                      {item.text}
                    </div>

                    <p
                      className={`mt-1 text-xs text-gray-400 ${
                        isMine ? 'text-right' : 'text-left'
                      }`}
                    >
                      {getTime(item.createdAt)}
                    </p>
                  </div>

                  {isMine && (
                    <ProfileImage
                      image={currentUser.profileImage}
                      nickname={currentUser.nickname}
                    />
                  )}
                </div>
              )
            })
          )}
        </section>

        <div className="sticky bottom-0 rounded-2xl border border-pink-100 bg-white p-2 shadow-sm">
          <div className="flex items-center gap-2">
            <input
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  handleSend()
                }
              }}
              placeholder="메시지를 입력해 주세요."
              maxLength={1000}
              className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm outline-none"
            />

            <button
              type="button"
              onClick={handleSend}
              disabled={!message.trim()}
              className="shrink-0 rounded-xl bg-pink-400 px-5 py-3 text-sm font-bold text-white transition hover:bg-pink-500 disabled:cursor-not-allowed disabled:bg-gray-300"
            >
              전송
            </button>
          </div>

          <p className="px-3 pb-1 text-right text-[10px] text-gray-300">
            Enter 키로 전송 · 최대 1,000자
          </p>
        </div>
      </main>
    </div>
  )
}

export default ChatPage
