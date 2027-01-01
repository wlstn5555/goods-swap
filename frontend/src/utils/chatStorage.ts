
import { getApplications } from './applicationStorage'
import { getTradePostById } from './tradePostStorage'
import { toServerTimestamp } from './dateFormat'

export type ChatMessage = {
  id: number
  applicationId: number
  senderId: number
  senderNickname: string
  text: string
  createdAt: string
}

const STORAGE_KEY = 'goods-swap-chat-messages'
const READ_KEY = 'goods-swap-chat-read'

export function getChatMessages(): ChatMessage[] {
  const saved = localStorage.getItem(STORAGE_KEY)

  if (!saved) return []

  try {
    return JSON.parse(saved) as ChatMessage[]
  } catch {
    return []
  }
}

export function getMessagesByApplication(
  applicationId: number,
): ChatMessage[] {
  return getChatMessages()
    .filter((message) => message.applicationId === applicationId)
    .sort(
      (a, b) =>
        toServerTimestamp(a.createdAt) - toServerTimestamp(b.createdAt),
    )
}

function getReadData(): Record<string, string> {
  const saved = localStorage.getItem(READ_KEY)

  if (!saved) return {}

  try {
    return JSON.parse(saved) as Record<string, string>
  } catch {
    return {}
  }
}

export function markChatAsRead(
  userId: number,
  applicationId: number,
): void {
  const readData = getReadData()
  const key = `${userId}-${applicationId}`

  readData[key] = new Date().toISOString()

  localStorage.setItem(READ_KEY, JSON.stringify(readData))

  window.dispatchEvent(new Event('goods-swap-chat-update'))
}

export function getUnreadMessageCountByApplication(
  userId: number,
  applicationId: number,
): number {
  const readData = getReadData()
  const key = `${userId}-${applicationId}`
  const lastReadAt = readData[key]

  return getMessagesByApplication(applicationId).filter((message) => {
    if (message.senderId === userId) return false

    if (!lastReadAt) return true

    return toServerTimestamp(message.createdAt) > toServerTimestamp(lastReadAt)
  }).length
}

export function getUnreadMessageCount(userId: number): number {
  const messages = getChatMessages()
  const readData = getReadData()
  const applications = getApplications()

  return messages.filter((message) => {
    // 내가 보낸 메시지는 제외
    if (message.senderId === userId) return false

    // 해당 채팅의 신청 정보 확인
    const application = applications.find(
      (item) => item.id === message.applicationId,
    )

    if (!application || application.userId === undefined) {
      return false
    }

    // 게시글 작성자 확인
    const post = getTradePostById(Number(application.postId))

    if (!post || post.userId === undefined) {
      return false
    }

    // 게시글 작성자 또는 신청자만 채팅 참여 가능
    const isParticipant =
      post.userId === userId ||
      application.userId === userId

    if (!isParticipant) return false

    // 마지막으로 읽은 시각 확인
    const lastReadAt =
      readData[`${userId}-${message.applicationId}`]

    return (
      !lastReadAt ||
      toServerTimestamp(message.createdAt) > toServerTimestamp(lastReadAt)
    )
  }).length
}

export function saveChatMessage(
  message: Omit<ChatMessage, 'id' | 'createdAt'>,
): ChatMessage {
  const messages = getChatMessages()

  const newMessage: ChatMessage = {
    ...message,
    id: Date.now() + Math.floor(Math.random() * 1000),
    createdAt: new Date().toISOString(),
  }

  messages.push(newMessage)

  localStorage.setItem(STORAGE_KEY, JSON.stringify(messages))

  window.dispatchEvent(new Event('goods-swap-chat-update'))

  return newMessage
}
