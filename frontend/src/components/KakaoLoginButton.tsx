import { useEffect, useState } from 'react'
import { fetchKakaoAuthUrlApi } from '../utils/authStorage'

type KakaoLoginButtonProps = {
  requireAgreement?: boolean
  agreed?: boolean
}

// 카카오 소셜 로그인 시작 버튼 (공식 노란색 #FEE500)
function KakaoLoginButton({
  requireAgreement = false,
  agreed = true,
}: KakaoLoginButtonProps) {
  const [authUrl, setAuthUrl] = useState('')
  const [enabled, setEnabled] = useState(false)
  const [isChecked, setIsChecked] = useState(false)
  const [isRedirecting, setIsRedirecting] = useState(false)

  useEffect(() => {
    let cancelled = false

    const redirectUri = `${window.location.origin}/auth/kakao/callback`

    fetchKakaoAuthUrlApi(redirectUri)
      .then((result) => {
        if (cancelled) return

        setEnabled(result.enabled && !!result.authUrl)
        setAuthUrl(result.authUrl)
      })
      .catch(() => {
        if (cancelled) return

        setEnabled(false)
        setAuthUrl('')
      })
      .finally(() => {
        if (!cancelled) {
          setIsChecked(true)
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  const handleKakaoLogin = () => {
    if (requireAgreement && !agreed) {
      alert('이용약관 및 개인정보처리방침에 동의해 주세요.')
      return
    }

    if (!enabled || !authUrl) {
      alert(
        '카카오 로그인이 아직 준비 중이에요. 조금만 기다려 주세요.\n그동안 이메일로 계속 이용할 수 있어요.',
      )
      return
    }

    setIsRedirecting(true)
    window.location.href = authUrl
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleKakaoLogin}
        disabled={isRedirecting}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FEE500] py-4 font-bold text-[#191919] transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5 shrink-0"
          aria-hidden="true"
        >
          <path
            fill="#191919"
            d="M12 3C6.48 3 2 6.55 2 10.92c0 2.79 1.84 5.25 4.62 6.68-.2.75-.74 2.73-.85 3.15-.13.52.19.51.4.37.16-.11 2.57-1.75 3.62-2.47.72.11 1.46.17 2.21.17 5.52 0 10-3.55 10-7.9C22 6.55 17.52 3 12 3z"
          />
        </svg>

        <span>
          {isRedirecting
            ? '카카오로 이동 중...'
            : '카카오로 3초 만에 시작하기'}
        </span>
      </button>

      {isChecked && !enabled && (
        <p className="rounded-xl bg-[#FFFCFA] px-3 py-2 text-center text-xs leading-relaxed text-gray-400">
          카카오 로그인이 아직 준비 중이에요. 준비가 끝나면 이 버튼이 바로
          동작해요. 그동안 아래 이메일로 계속 이용해 주세요.
        </p>
      )}
    </div>
  )
}

export default KakaoLoginButton
