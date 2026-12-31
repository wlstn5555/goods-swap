
import { useEffect } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Header from './components/Header'
import BottomNav from './components/BottomNav'
import Footer from './components/Footer'
import { fetchCurrentUser, getToken } from './utils/authStorage'

import HomePage from './page/HomePage'
import CategoryPage from './page/CategoryPage'
import ProductDetailPage from './page/ProductDetailPage'
import CreateTradePostPage from './page/CreateTradePostPage'
import ManageApplicationsPage from './page/ManageApplicationsPage'
import ChatPage from './page/ChatPage'
import ChatsPage from './page/ChatsPage'
import LoginPage from './page/LoginPage'
import SignupPage from './page/SignupPage'
import MyPage from './page/MyPage'
import NotificationsPage from './page/NotificationsPage'
import FindIdPage from './page/FindIdPage'
import FindPasswordPage from './page/FindPasswordPage'
import InquiryPage from './page/InquiryPage'
import GuidePage from './page/GuidePage'
import SettingsPage from './page/SettingsPage'
import UserShopPage from './page/UserShopPage'
import AdminPage from './page/AdminPage'
import TermsPage from './page/TermsPage'
import PrivacyPage from './page/PrivacyPage'

function App() {
  useEffect(() => {
    const token = getToken()

    if (token) {
      fetchCurrentUser()
        .then(() => {
          // 서버에서 받은 최신 정보(role 포함)를 화면에 반영
          window.dispatchEvent(new Event('goods-swap-profile-update'))
        })
        .catch(() => {
          // 서버 연결 실패 시 기존 화면 실행은 유지
        })
    }
  }, [])

  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col bg-white text-[#1C1A1E]">
        <Header />

        <main className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/category/:categoryId" element={<CategoryPage />} />
            <Route path="/product/:productId" element={<ProductDetailPage />} />
            <Route path="/shop/:userId" element={<UserShopPage />} />
            <Route path="/create" element={<CreateTradePostPage />} />
            <Route path="/edit/:postId" element={<CreateTradePostPage />} />
            <Route path="/chats" element={<ChatsPage />} />
            <Route path="/chat/:chatId" element={<ChatPage />} />

            <Route
              path="/manage-applications/:postId"
              element={<ManageApplicationsPage />}
            />

            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/find-id" element={<FindIdPage />} />
            <Route path="/find-password" element={<FindPasswordPage />} />
            <Route path="/inquiry" element={<InquiryPage />} />
            <Route path="/guide" element={<GuidePage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/mypage" element={<MyPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />

            <Route
              path="/notifications"
              element={<NotificationsPage />}
            />

            <Route
              path="*"
              element={
                <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
                  <p className="text-6xl">🔍</p>
                  <h2 className="mt-5 text-2xl font-black text-[#1C1A1E]">
                    페이지를 찾을 수 없어요.
                  </h2>
                  <a href="/" className="mt-5 font-bold text-[#D66A94] hover:text-[#B8507A]">
                    홈으로 돌아가기 →
                  </a>
                </div>
              }
            />
          </Routes>
        </main>

        <Footer />

        <BottomNav />
      </div>
    </BrowserRouter>
  )
}

export default App
