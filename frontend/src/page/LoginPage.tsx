
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { loginApi } from '../utils/authStorage'

function LoginPage() {
  const navigate = useNavigate()

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (!identifier.trim() || !password) {
      alert('아이디와 비밀번호를 입력해 주세요.')
      return
    }

    try {
      setIsLoading(true)

      await loginApi(identifier, password)

      alert('로그인 성공! 반가워요.')
      navigate('/')
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : '로그인 중 오류가 발생했어요.',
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

          <form onSubmit={handleLogin} className="mt-9 space-y-5">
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
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="아이디 입력 (기존 회원은 이메일)"
                autoCapitalize="none"
                autoCorrect="off"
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
                onChange={(e) => setPassword(e.target.value)}
                placeholder="비밀번호를 입력해 주세요."
                required
                className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-4 text-sm text-[#1C1A1E] outline-none transition placeholder:text-gray-400 focus:border-[#D66A94]"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-full bg-[#D66A94] py-4 font-bold text-white transition hover:bg-[#C25C86] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? '로그인 중...' : '로그인'}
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
