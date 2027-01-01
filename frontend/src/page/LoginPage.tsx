import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { loginApi } from '../utils/authStorage'

const LOGIN_ERROR_FALLBACK =
  '로그인 중 오류가 발생했어요. 잠시 후 다시 시도해 주세요.'

function LoginPage() {
  const navigate = useNavigate()

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [statusMessage, setStatusMessage] = useState('')

  const redirectTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current)
      }
    }
  }, [])

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (isLoading || statusMessage) {
      return
    }

    setErrorMessage('')
    setStatusMessage('')

    if (!identifier.trim() || !password) {
      setErrorMessage('아이디와 비밀번호를 입력해 주세요.')
      return
    }

    try {
      setIsLoading(true)

      await loginApi(identifier, password)

      setStatusMessage('로그인 성공! 반가워요.')
      redirectTimerRef.current = window.setTimeout(() => {
        navigate('/')
      }, 700)
    } catch (error) {
      setErrorMessage(
        error instanceof Error && error.message
          ? error.message
          : LOGIN_ERROR_FALLBACK,
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="flex min-h-[80vh] items-center justify-center bg-white px-5 py-12">
      <div className="w-full max-w-md">
        <div className="rounded-3xl border border-gray-100 bg-white px-7 py-10 shadow-sm sm:px-10">
          <div className="text-center">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-2xl font-black tracking-tight text-[#1C1A1E]"
            >
              GOODS SWAP
              <span
                aria-hidden="true"
                className="mt-0.5 inline-block h-1.5 w-1.5 rounded-full bg-[#E78BAE]"
              />
            </Link>

            <p className="mt-3 text-sm text-gray-400">
              좋아하는 굿즈를 나누는 즐거움
            </p>

            <h1 className="mt-8 text-2xl font-black text-[#1C1A1E]">
              다시 만나서 반가워요!
            </h1>

            <p className="mt-2 text-sm text-gray-400">
              로그인하고 나만의 굿즈를 관리해 보세요.
            </p>
          </div>

          <form onSubmit={handleLogin} noValidate className="mt-9 space-y-5">
            {errorMessage && (
              <p
                role="alert"
                className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold leading-6 text-red-500"
              >
                {errorMessage}
              </p>
            )}

            {statusMessage && (
              <p
                role="status"
                className="rounded-2xl border border-[#F3DCE6] bg-[#FDF4F8] px-4 py-3 text-sm font-semibold leading-6 text-[#D66A94]"
              >
                {statusMessage}
              </p>
            )}

            <div>
              <label
                htmlFor="loginIdentifier"
                className="mb-2 block text-sm font-bold text-[#1C1A1E]"
              >
                아이디
              </label>

              <input
                id="loginIdentifier"
                type="text"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value)
                  if (errorMessage) setErrorMessage('')
                }}
                placeholder="아이디 입력 (기존 회원은 이메일)"
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="username"
                spellCheck={false}
                required
                className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-4 text-sm text-[#1C1A1E] outline-none transition placeholder:text-gray-400 focus:border-[#D66A94]"
              />
            </div>

            <div>
              <label
                htmlFor="loginPassword"
                className="mb-2 block text-sm font-bold text-[#1C1A1E]"
              >
                비밀번호
              </label>

              <input
                id="loginPassword"
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  if (errorMessage) setErrorMessage('')
                }}
                placeholder="비밀번호를 입력해 주세요."
                autoComplete="current-password"
                required
                className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-4 text-sm text-[#1C1A1E] outline-none transition placeholder:text-gray-400 focus:border-[#D66A94]"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading || Boolean(statusMessage)}
              className="w-full rounded-full bg-[#D66A94] py-4 font-bold text-white transition hover:bg-[#C25C86] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading
                ? '로그인 중...'
                : statusMessage
                  ? '로그인 성공!'
                  : '로그인'}
            </button>
          </form>

          <div className="mt-5 text-center text-sm text-gray-400">
            <Link
              to="/find-id"
              className="font-bold text-[#D66A94] hover:text-[#B8507A]"
            >
              아이디 · 비밀번호 찾기
            </Link>
          </div>

          <div className="mt-7 text-center text-sm text-gray-400">
            아직 회원이 아니신가요?{' '}
            <Link
              to="/signup"
              className="font-bold text-[#D66A94] hover:text-[#B8507A]"
            >
              회원가입
            </Link>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-gray-400">
          © 2026 GOODS SWAP
        </p>
      </div>
    </main>
  )
}

export default LoginPage
