
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  signupApi,
  checkUsernameApi,
  checkNicknameApi,
  USERNAME_REGEX,
  USERNAME_RULE_MESSAGE,
} from '../utils/authStorage'

function SignupPage() {
  const navigate = useNavigate()

  const [username, setUsername] = useState('')
  const [nickname, setNickname] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [usernameChecked, setUsernameChecked] = useState(false)
  const [usernameAvailable, setUsernameAvailable] = useState(false)
  const [usernameMessage, setUsernameMessage] = useState('')
  const [isCheckingUsername, setIsCheckingUsername] = useState(false)

  const [nicknameChecked, setNicknameChecked] = useState(false)
  const [nicknameAvailable, setNicknameAvailable] = useState(false)
  const [nicknameMessage, setNicknameMessage] = useState('')
  const [isCheckingNickname, setIsCheckingNickname] = useState(false)

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [isLoading, setIsLoading] = useState(false)
  const [agreed, setAgreed] = useState(false)

  const handleUsernameChange = (value: string) => {
    setUsername(value.toLowerCase())

    setUsernameChecked(false)
    setUsernameAvailable(false)
    setUsernameMessage('')
  }

  const handleNicknameChange = (value: string) => {
    setNickname(value)

    setNicknameChecked(false)
    setNicknameAvailable(false)
    setNicknameMessage('')
  }

  const handleUsernameCheck = async () => {
    const value = username.trim()

    if (!value) {
      alert('아이디를 먼저 입력해 주세요.')
      return
    }

    if (!USERNAME_REGEX.test(value)) {
      setUsernameChecked(true)
      setUsernameAvailable(false)
      setUsernameMessage(USERNAME_RULE_MESSAGE)
      return
    }

    try {
      setIsCheckingUsername(true)

      const result = await checkUsernameApi(value)

      setUsernameChecked(true)
      setUsernameAvailable(result.available)
      setUsernameMessage(result.message)
    } finally {
      setIsCheckingUsername(false)
    }
  }

  const handleNicknameCheck = async () => {
    const value = nickname.trim()

    if (!value) {
      alert('닉네임을 먼저 입력해 주세요.')
      return
    }

    if (value.length < 2 || value.length > 15) {
      setNicknameChecked(true)
      setNicknameAvailable(false)
      setNicknameMessage('닉네임은 2자 이상 15자 이하로 입력해 주세요.')
      return
    }

    try {
      setIsCheckingNickname(true)

      const result = await checkNicknameApi(value)

      setNicknameChecked(true)
      setNicknameAvailable(result.available)
      setNicknameMessage(result.message)
    } finally {
      setIsCheckingNickname(false)
    }
  }

  const handleSignup = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (!username.trim() || !nickname.trim() || !password) {
      alert('모든 항목을 입력해 주세요.')
      return
    }

    if (!USERNAME_REGEX.test(username.trim())) {
      alert(USERNAME_RULE_MESSAGE)
      return
    }

    if (!usernameChecked || !usernameAvailable) {
      alert('아이디 중복확인을 해 주세요.')
      return
    }

    if (!nicknameChecked || !nicknameAvailable) {
      alert('닉네임 중복확인을 해 주세요.')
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

      await signupApi(username, nickname, password)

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
    <main className="flex min-h-[80vh] items-center justify-center bg-white px-5 py-12">
      <div className="w-full max-w-md rounded-3xl border border-gray-100 bg-white px-7 py-10 shadow-sm sm:px-10">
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

          <h1 className="mt-8 text-2xl font-black text-[#1C1A1E]">
            회원가입
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            굿즈 교환의 즐거움을 함께해요!
          </p>

          <p className="mt-6 rounded-2xl bg-[#FDF4F8] px-4 py-3 text-xs font-semibold leading-relaxed text-[#B8507A]">
            🔒 이메일·생년월일·전화번호를 받지 않아요! 아이디와 닉네임만으로
            안전하게 시작하세요.
          </p>
        </div>

        <form onSubmit={handleSignup} className="mt-8 space-y-5">
          {/* 아이디 */}
          <div>
            <label
              htmlFor="signupUsername"
              className="mb-2 block text-sm font-bold text-[#1C1A1E]"
            >
              아이디
            </label>

            <div className="flex gap-2">
              <input
                id="signupUsername"
                value={username}
                onChange={(e) => handleUsernameChange(e.target.value)}
                placeholder="영문 소문자·숫자·_·- 4~20자"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                maxLength={20}
                required
                className="min-w-0 flex-1 rounded-2xl border border-gray-200 bg-white px-4 py-4 text-sm text-[#1C1A1E] outline-none placeholder:text-gray-400 focus:border-[#D66A94]"
              />

              <button
                type="button"
                onClick={handleUsernameCheck}
                disabled={isCheckingUsername}
                className="shrink-0 rounded-2xl bg-[#FCE8EF] px-4 text-sm font-bold text-[#D66A94] transition hover:bg-[#F9DCE8] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isCheckingUsername ? '확인 중...' : '중복확인'}
              </button>
            </div>

            {usernameChecked ? (
              <p
                className={`mt-2 text-xs font-medium ${
                  usernameAvailable ? 'text-green-600' : 'text-red-500'
                }`}
              >
                {usernameMessage}
              </p>
            ) : (
              <p className="mt-2 text-xs text-gray-400">
                로그인할 때 사용할 아이디예요. 영문 소문자, 숫자, 밑줄(_),
                하이픈(-)으로 4~20자.
              </p>
            )}
          </div>

          {/* 닉네임 */}
          <div>
            <label
              htmlFor="signupNickname"
              className="mb-2 block text-sm font-bold text-[#1C1A1E]"
            >
              닉네임
            </label>

            <div className="flex gap-2">
              <input
                id="signupNickname"
                value={nickname}
                onChange={(e) => handleNicknameChange(e.target.value)}
                placeholder="사용할 닉네임 (2~15자)"
                maxLength={15}
                required
                className="min-w-0 flex-1 rounded-2xl border border-gray-200 bg-white px-4 py-4 text-sm text-[#1C1A1E] outline-none placeholder:text-gray-400 focus:border-[#D66A94]"
              />

              <button
                type="button"
                onClick={handleNicknameCheck}
                disabled={isCheckingNickname}
                className="shrink-0 rounded-2xl bg-[#FCE8EF] px-4 text-sm font-bold text-[#D66A94] transition hover:bg-[#F9DCE8] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isCheckingNickname ? '확인 중...' : '중복확인'}
              </button>
            </div>

            {nicknameChecked && (
              <p
                className={`mt-2 text-xs font-medium ${
                  nicknameAvailable ? 'text-green-600' : 'text-red-500'
                }`}
              >
                {nicknameMessage}
              </p>
            )}
          </div>

          {/* 비밀번호 */}
          <div>
            <label
              htmlFor="signupPassword"
              className="mb-2 block text-sm font-bold text-[#1C1A1E]"
            >
              비밀번호
            </label>

            <div className="relative">
              <input
                id="signupPassword"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="8자 이상 입력해 주세요."
                required
                minLength={8}
                maxLength={72}
                className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-4 pr-16 text-sm text-[#1C1A1E] outline-none placeholder:text-gray-400 focus:border-[#D66A94]"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-[#D66A94] hover:text-[#B8507A]"
              >
                {showPassword ? '숨기기' : '보기'}
              </button>
            </div>
          </div>

          {/* 비밀번호 확인 */}
          <div>
            <label
              htmlFor="signupConfirmPassword"
              className="mb-2 block text-sm font-bold text-[#1C1A1E]"
            >
              비밀번호 확인
            </label>

            <div className="relative">
              <input
                id="signupConfirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="비밀번호를 다시 입력해 주세요."
                required
                maxLength={72}
                className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-4 pr-16 text-sm text-[#1C1A1E] outline-none placeholder:text-gray-400 focus:border-[#D66A94]"
              />

              <button
                type="button"
                onClick={() =>
                  setShowConfirmPassword(!showConfirmPassword)
                }
                className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-[#D66A94] hover:text-[#B8507A]"
              >
                {showConfirmPassword ? '숨기기' : '보기'}
              </button>
            </div>
          </div>

          {/* 이용약관 · 개인정보처리방침 동의 */}
          <div className="rounded-2xl border border-gray-100 bg-[#FAF9FB] px-4 py-4">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#D66A94]"
              />

              <span className="text-xs leading-relaxed text-[#1C1A1E]">
                <span className="font-bold text-[#D66A94]">[필수]</span>{' '}
                <Link
                  to="/terms"
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-[#D66A94] underline hover:text-[#B8507A]"
                >
                  이용약관
                </Link>
                및{' '}
                <Link
                  to="/privacy"
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-[#D66A94] underline hover:text-[#B8507A]"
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
            className="w-full rounded-full bg-[#D66A94] py-4 font-bold text-white transition hover:bg-[#C25C86] disabled:cursor-not-allowed disabled:opacity-60"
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
          <Link to="/login" className="font-bold text-[#D66A94] hover:text-[#B8507A]">
            로그인
          </Link>
        </p>
      </div>
    </main>
  )
}

export default SignupPage
