import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { kakaoLoginApi } from '../utils/authStorage'

// 카카오 인가 코드는 1회용이라 React StrictMode의 effect 중복 실행을 useRef로 막는다.
function KakaoCallbackPage() {
  const navigate = useNavigate()
  const requestedRef = useRef(false)

  const [status, setStatus] = useState<'loading' | 'error'>('loading')
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    // StrictMode에서 effect가 두 번 실행되어도 실제 요청은 한 번만 보낸다.
    if (requestedRef.current) return
    requestedRef.current = true

    const params = new URLSearchParams(window.location.search)
    const code = params.get('code')
    const error = params.get('error')
    const errorDescription = params.get('error_description')

    if (error) {
      setStatus('error')
      setErrorMessage(
        errorDescription
          ? `카카오 로그인이 취소되었어요: ${errorDescription}`
          : '카카오 로그인이 취소되었어요. 다시 시도해 주세요.',
      )
      return
    }

    if (!code) {
      setStatus('error')
      setErrorMessage(
        '카카오 인가 코드가 없어요. 로그인 버튼을 다시 눌러 주세요.',
      )
      return
    }

    const redirectUri = `${window.location.origin}/auth/kakao/callback`
    const processLogin = async () => {
      try {
        setStatus('loading')
        setErrorMessage('')

        await kakaoLoginApi(code, redirectUri)

        window.dispatchEvent(new Event('goods-swap-profile-update'))
        navigate('/', { replace: true })
      } catch (caughtError) {
        setStatus('error')
        setErrorMessage(
          caughtError instanceof Error
            ? caughtError.message
            : '카카오 로그인 중 오류가 발생했어요. 다시 시도해 주세요.',
        )
      }
    }

    processLogin()
  }, [navigate])

  if (status === 'loading') {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#FFF9F5] px-5 py-12">
        <div className="w-full max-w-md rounded-[32px] border border-pink-100 bg-white px-7 py-12 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#FEE500] text-2xl">
            💬
          </div>

          <h1 className="mt-6 text-xl font-black text-[#51434A]">
            카카오 로그인 처리 중이에요...
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            잠시만 기다려 주세요. 자동으로 이동할게요!
          </p>
        </div>
      </main>
    )
  }

  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-[#FFF9F5] px-5 py-12">
      <div className="w-full max-w-md rounded-[32px] border border-pink-100 bg-white px-7 py-12 text-center shadow-sm">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#FFF1F3] text-2xl">
          😢
        </div>

        <h1 className="mt-6 text-xl font-black text-[#51434A]">
          카카오 로그인에 실패했어요
        </h1>

        <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-500">
          {errorMessage}
        </p>

        <div className="mt-8 space-y-2">
          <Link
            to="/login"
            className="block w-full rounded-2xl bg-[#FEE500] py-4 font-bold text-[#191919] transition hover:brightness-95"
          >
            로그인 페이지로 돌아가기
          </Link>

          <Link
            to="/"
            className="block w-full rounded-2xl border border-pink-100 bg-[#FFFCFA] py-4 text-sm font-bold text-pink-500 transition hover:bg-pink-50"
          >
            홈으로 돌아가기
          </Link>
        </div>
      </div>
    </main>
  )
}

export default KakaoCallbackPage
