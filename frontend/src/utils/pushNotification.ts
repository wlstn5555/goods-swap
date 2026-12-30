import { getToken, onMessage } from 'firebase/messaging'
import { getFirebaseMessaging } from '../firebase'

export async function requestPushPermission(): Promise<string | null> {
  try {
    if (!('Notification' in window)) {
      alert('이 브라우저는 알림을 지원하지 않습니다.')
      return null
    }

    if (!('serviceWorker' in navigator)) {
      alert('서비스 워커를 지원하지 않는 브라우저입니다.')
      return null
    }

    const messaging = await getFirebaseMessaging()

    if (!messaging) {
      alert('이 브라우저에서는 푸시 알림을 지원하지 않습니다.')
      return null
    }

    const permission = await Notification.requestPermission()

    if (permission !== 'granted') {
      alert('알림 권한이 허용되지 않았습니다.')
      return null
    }

    const registration = await navigator.serviceWorker.register(
      '/firebase-messaging-sw.js',
    )

    const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY

    if (!vapidKey) {
      throw new Error('Firebase VAPID 공개 키가 설정되지 않았습니다.')
    }

    const token = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: registration,
    })

    if (!token) {
      alert('푸시 알림 토큰을 발급받지 못했습니다.')
      return null
    }

    console.log('FCM Token:', token)
    return token
  } catch (error) {
    console.error('푸시 알림 설정 오류:', error)
    alert('푸시 알림 설정 중 오류가 발생했습니다.')
    return null
  }
}

export async function listenForegroundMessages(): Promise<() => void> {
  const messaging = await getFirebaseMessaging()

  if (!messaging) {
    return () => {}
  }

  return onMessage(messaging, (payload) => {
    const title = payload.notification?.title || 'GOODS SWAP'
    const body = payload.notification?.body || '새로운 알림이 도착했어요!'

    if (Notification.permission === 'granted') {
      new Notification(title, {
        body,
        icon: '/favicon.ico',
      })
    }
  })
}