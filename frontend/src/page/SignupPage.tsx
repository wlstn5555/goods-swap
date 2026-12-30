
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  signup,
  checkNicknameAvailable,
  checkEmailAvailable,
} from '../utils/authStorage'
import KakaoLoginButton from '../components/KakaoLoginButton'

function SignupPage() {
  const navigate = useNavigate()

  const [nickname, setNickname] = useState('')
  const [email, setEmail] = useState('')
  const [birthDate, setBirthDate] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [nicknameChecked, setNicknameChecked] = useState(false)
  const [nicknameAvailable, setNicknameAvailable] = useState(false)

  const [emailChecked, setEmailChecked] = useState(false)
  const [emailAvailable, setEmailAvailable] = useState(false)

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [isLoading, setIsLoading] = useState(false)
  const [agreed, setAgreed] = useState(false)

  const handleNicknameChange = (value: string) => {
    setNickname(value)
    setNicknameChecked(false)
    setNicknameAvailable(false)
  }

  const handleEmailChange = (value: string) => {
    setEmail(value)
    setEmailChecked(false)
    setEmailAvailable(false)
  }

  const handleNicknameCheck = () => {
    if (!nickname.trim()) {
      alert('닉네임을 먼저 입력해 주세요.')
      return
    }

    if (nickname.trim().length < 2) {
      alert('닉네임은 2자 이상 입력해 주세요.')
      return
    }

    const available = checkNicknameAvailable(nickname)

    setNicknameChecked(true)
    setNicknameAvailable(available)

    alert(
      available
        ? '사용할 수 있는 닉네임입니다!'
        : '이미 사용 중인 닉네임입니다.',
    )
  }

  const handleEmailCheck = () => {
    if (!email.trim()) {
      alert('이메일을 먼저 입력해 주세요.')
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!emailRegex.test(email.trim())) {
      alert('올바른 이메일 형식으로 입력해 주세요.')
      return
    }

    const available = checkEmailAvailable(email)

    setEmailChecked(true)
    setEmailAvailable(available)

    alert(
      available
        ? '사용할 수 있는 이메일입니다!'
        : '이미 가입된 이메일입니다.',
    )
  }

  const handleSignup = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (!nickname.trim() || !email.trim() || !password) {
      alert('모든 항목을 입력해 주세요.')
      return
    }

    if (!birthDate) {
      alert('생년월일을 입력해 주세요.')
      return
    }

    if (!nicknameChecked || !nicknameAvailable) {
      alert('닉네임 중복확인을 해 주세요.')
      return
    }

    if (!emailChecked || !emailAvailable) {
      alert('이메일 중복확인을 해 주세요.')
      return
    }

    if (password.length < 8) {
      alert('비밀번호는 8자 이상 입력해 주세요.')
      return
    }

    if (password !== confirmPassword) {
      alert('비밀번호가 일치하지 않아요.')
      return
    }

    if (!agreed) {
      alert('이용약관 및 개인정보처리방침에 동의해 주세요.')
      return
    }

    try {
      setIsLoading(true)

      await signup(nickname, email, password, birthDate)

      alert('회원가입이 완료됐어요! 로그인해 주세요.')
      navigate('/login')
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : '회원가입 중 오류가 발생했어요.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="flex min-h-[80vh] items-center justify-center bg-[#FFF9F5] px-5 py-12">
      <div className="w-full max-w-md rounded-[32px] border border-pink-100 bg-white px-7 py-10 shadow-sm sm:px-10">
        <div className="text-center">
          <Link to="/" className="text-3xl font-black text-[#E78BAE]">
            GOODS SWAP
          </Link>

          <h1 className="mt-8 text-2xl font-black text-[#51434A]">
            회원가입
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            굿즈 교환의 즐거움을 함께해요!
          </p>
        </div>

        <div className="mt-8 space-y-2">
          <KakaoLoginButton requireAgreement agreed={agreed} />

          <p className="text-center text-[11px] leading-relaxed text-gray-400">
            카카오로 시작하면{' '}
            <Link
              to="/terms"
              target="_blank"
              rel="noreferrer"
              className="font-bold text-[#E78BAE] underline"
            >
              이용약관
            </Link>{' '}
            및{' '}
            <Link
              to="/privacy"
              target="_blank"
              rel="noreferrer"
              className="font-bold text-[#E78BAE] underline"
            >
              개인정보처리방침
            </Link>
            에 동의한 것으로 간주돼요. 아래 [필수] 동의 체크 후 이용해 주세요.
          </p>
        </div>

        <div className="my-7 flex items-center gap-3">
          <span className="h-px flex-1 bg-pink-100" />
          <span className="shrink-0 text-xs text-gray-400">
            또는 이메일로 계속하기
          </span>
          <span className="h-px flex-1 bg-pink-100" />
        </div>

        <form onSubmit={handleSignup} className="mt-0 space-y-5">
          {/* 닉네임 */}
          <div>
            <label className="mb-2 block text-sm font-bold">닉네임</label>

            <div className="flex gap-2">
              <input
                value={nickname}
                onChange={(e) => handleNicknameChange(e.target.value)}
                placeholder="사용할 닉네임"
                required
                className="min-w-0 flex-1 rounded-2xl border border-pink-100 bg-[#FFFCFA] px-4 py-4 text-sm outline-none focus:border-pink-400"
              />

              <button
                type="button"
                onClick={handleNicknameCheck}
                className="shrink-0 rounded-2xl bg-[#FCE8EF] px-4 text-sm font-bold text-pink-600 hover:bg-pink-100"
              >
                중복확인
              </button>
            </div>

            {nicknameChecked && (
              <p
                className={`mt-2 text-xs font-medium ${
                  nicknameAvailable ? 'text-green-600' : 'text-red-500'
                }`}
              >
                {nicknameAvailable
                  ? '사용할 수 있는 닉네임입니다.'
                  : '이미 사용 중이거나 사용할 수 없는 닉네임입니다.'}
              </p>
            )}
          </div>

          {/* 이메일 */}
          <div>
            <label className="mb-2 block text-sm font-bold">이메일</label>

            <div className="flex gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => handleEmailChange(e.target.value)}
                placeholder="example@email.com"
                required
                className="min-w-0 flex-1 rounded-2xl border border-pink-100 bg-[#FFFCFA] px-4 py-4 text-sm outline-none focus:border-pink-400"
              />

              <button
                type="button"
                onClick={handleEmailCheck}
                className="shrink-0 rounded-2xl bg-[#FCE8EF] px-4 text-sm font-bold text-pink-600 hover:bg-pink-100"
              >
                중복확인
              </button>
            </div>

            {emailChecked && (
              <p
                className={`mt-2 text-xs font-medium ${
                  emailAvailable ? 'text-green-600' : 'text-red-500'
                }`}
              >
                {emailAvailable
                  ? '사용할 수 있는 이메일입니다.'
                  : '이미 가입된 이메일이거나 올바르지 않은 이메일입니다.'}
              </p>
            )}
          </div>
          {/* 생년월일 */}
          <div>
            <label className="mb-2 block text-sm font-bold">
              생년월일
            </label>

            <input
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              required
              max={new Date().toISOString().split('T')[0]}
              className="w-full rounded-2xl border border-pink-100 bg-[#FFFCFA] px-4 py-4 text-sm outline-none focus:border-pink-400"
            />
          </div>

          {/* 비밀번호 */}
          <div>
            <label className="mb-2 block text-sm font-bold">비밀번호</label>

            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="8자 이상 입력해 주세요."
                required
                minLength={8}
                className="w-full rounded-2xl border border-pink-100 bg-[#FFFCFA] px-4 py-4 pr-16 text-sm outline-none focus:border-pink-400"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-pink-500"
              >
                {showPassword ? '숨기기' : '보기'}
              </button>
            </div>
          </div>

          {/* 비밀번호 확인 */}
          <div>
            <label className="mb-2 block text-sm font-bold">
              비밀번호 확인
            </label>

            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="비밀번호를 다시 입력해 주세요."
                required
                className="w-full rounded-2xl border border-pink-100 bg-[#FFFCFA] px-4 py-4 pr-16 text-sm outline-none focus:border-pink-400"
              />

              <button
                type="button"
                onClick={() =>
                  setShowConfirmPassword(!showConfirmPassword)
                }
                className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-pink-500"
              >
                {showConfirmPassword ? '숨기기' : '보기'}
              </button>
            </div>
          </div>

          {/* 이용약관 · 개인정보처리방침 동의 */}
          <div className="rounded-2xl border border-pink-100 bg-[#FFFCFA] px-4 py-4">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-pink-400"
              />

              <span className="text-xs leading-relaxed text-[#51434A]">
                <span className="font-bold text-pink-500">[필수]</span>{' '}
                <Link
                  to="/terms"
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-[#E78BAE] underline"
                >
                  이용약관
                </Link>{' '}
                및{' '}
                <Link
                  to="/privacy"
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-[#E78BAE] underline"
                >
                  개인정보처리방침
                </Link>
                에 동의합니다.
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={isLoading || !agreed}
            className="w-full rounded-2xl bg-pink-400 py-4 font-bold text-white hover:bg-pink-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? '가입 처리 중...' : '회원가입'}
          </button>

          {!agreed && (
            <p className="text-center text-xs text-gray-400">
              이용약관 및 개인정보처리방침에 동의하면 회원가입 버튼이
              활성화돼요.
            </p>
          )}
        </form>

        <p className="mt-7 text-center text-sm text-gray-400">
          이미 계정이 있으신가요?{' '}
          <Link to="/login" className="font-bold text-pink-500">
            로그인
          </Link>
        </p>
      </div>
    </main>
  )
}

export default SignupPage
