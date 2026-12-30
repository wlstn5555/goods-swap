
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { login } from '../utils/authStorage'
import KakaoLoginButton from '../components/KakaoLoginButton'

function LoginPage() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (!email.trim() || !password) {
      alert('이메일과 비밀번호를 입력해 주세요.')
      return
    }

    try {
      setIsLoading(true)

      await login(email, password)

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
    <main className="flex min-h-[80vh] items-center justify-center bg-[#FFF9F5] px-5 py-12">
      <div className="w-full max-w-md">
        <div className="rounded-[32px] border border-pink-100 bg-white px-7 py-10 shadow-sm sm:px-10">
          <div className="text-center">
            <Link to="/" className="text-3xl font-black tracking-tight text-[#E78BAE]">
              GOODS SWAP
            </Link>

            <p className="mt-3 text-sm text-gray-400">
              좋아하는 굿즈를 나누는 즐거움
            </p>

            <h1 className="mt-8 text-2xl font-black text-[#51434A]">
              다시 만나서 반가워요!
            </h1>

            <p className="mt-2 text-sm text-gray-400">
              로그인하고 나만의 굿즈를 관리해 보세요.
            </p>
          </div>

          <div className="mt-8">
            <KakaoLoginButton />
          </div>

          <div className="my-7 flex items-center gap-3">
            <span className="h-px flex-1 bg-pink-100" />
            <span className="shrink-0 text-xs text-gray-400">
              또는 이메일로 계속하기
            </span>
            <span className="h-px flex-1 bg-pink-100" />
          </div>

          <form onSubmit={handleLogin} className="mt-0 space-y-5">
            <div>
              <label className="mb-2 block text-sm font-bold text-[#51434A]">
                이메일
              </label>

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@email.com"
                required
                className="w-full rounded-2xl border border-pink-100 bg-[#FFFCFA] px-4 py-4 text-sm outline-none transition focus:border-pink-400"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-[#51434A]">
                비밀번호
              </label>

              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="비밀번호를 입력해 주세요."
                required
                className="w-full rounded-2xl border border-pink-100 bg-[#FFFCFA] px-4 py-4 text-sm outline-none transition focus:border-pink-400"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-2xl bg-pink-400 py-4 font-bold text-white transition hover:bg-pink-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? '로그인 중...' : '로그인'}
            </button>
          </form>

          <div className="mt-5 flex justify-center gap-4 text-sm text-gray-400">
            <Link
              to="/find-id"
              className="hover:text-pink-500"
            >
              아이디 찾기
            </Link>

            <span className="text-pink-200">|</span>

            <Link
              to="/find-password"
              className="hover:text-pink-500"
            >
              비밀번호 찾기
            </Link>
          </div>

          <div className="mt-7 text-center text-sm text-gray-400">
            아직 회원이 아니신가요?{' '}
            <Link
              to="/signup"
              className="font-bold text-pink-500 hover:text-pink-600"
            >
              회원가입
            </Link>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-gray-300">
          © 2026 GOODS SWAP
        </p>
      </div>
    </main>
  )
}

export default LoginPage
