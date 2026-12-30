importScripts(
  'https://www.gstatic.com/firebasejs/11.10.0/firebase-app-compat.js',
)
importScripts(
  'https://www.gstatic.com/firebasejs/11.10.0/firebase-messaging-compat.js',
)

firebase.initializeApp({
  apiKey: 'AIzaSyCqvbdOmx2lUMWTEkr1KzrAmQ7awXeusgA',
  authDomain: 'goods-swap.firebaseapp.com',
  projectId: 'goods-swap',
  storageBucket: 'goods-swap.firebasestorage.app',
  messagingSenderId: '201708351644',
  appId: '1:201708351644:web:6b5aa3da31fb2ba0493d59',
})

const messaging = firebase.messaging()

messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || 'GOODS SWAP'

  const options = {
    body: payload.notification?.body || '새로운 알림이 도착했어요!',
    icon: '/favicon.ico',
    data: {
      url: payload.data?.url || '/',
    },
  }

  self.registration.showNotification(title, options)
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()

  const targetUrl = event.notification.data?.url || '/'

  event.waitUntil(clients.openWindow(targetUrl))
})