
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { resetPassword } from '../utils/authStorage'

function FindPasswordPage() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [nickname, setNickname] = useState('')
  const [birthDate, setBirthDate] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleResetPassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (!email.trim() || !nickname.trim() || !birthDate) {
      alert('이메일, 닉네임, 생년월일을 입력해 주세요.')
      return
    }

    if (newPassword.length < 8) {
      alert('새 비밀번호는 8자 이상 입력해 주세요.')
      return
    }

    if (newPassword !== confirmPassword) {
      alert('새 비밀번호가 일치하지 않아요.')
      return
    }

    try {
      setIsLoading(true)

      await resetPassword(email, nickname, birthDate, newPassword)

      alert('비밀번호가 변경됐어요! 새 비밀번호로 로그인해 주세요.')
      navigate('/login')
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : '비밀번호 변경 중 오류가 발생했어요.',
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
            비밀번호 찾기
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            가입 정보를 확인하고 새 비밀번호를 설정해 주세요.
          </p>
        </div>

        <form onSubmit={handleResetPassword} className="mt-8 space-y-5">
          <div>
            <label className="mb-2 block text-sm font-bold">이메일</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="가입한 이메일"
              required
              className="w-full rounded-2xl border border-pink-100 bg-[#FFFCFA] px-4 py-4 text-sm outline-none focus:border-pink-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold">닉네임</label>
            <input
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="가입한 닉네임"
              required
              className="w-full rounded-2xl border border-pink-100 bg-[#FFFCFA] px-4 py-4 text-sm outline-none focus:border-pink-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold">생년월일</label>
            <input
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              required
              className="w-full rounded-2xl border border-pink-100 bg-[#FFFCFA] px-4 py-4 text-sm outline-none focus:border-pink-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold">새 비밀번호</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="8자 이상 입력해 주세요."
              minLength={8}
              required
              className="w-full rounded-2xl border border-pink-100 bg-[#FFFCFA] px-4 py-4 text-sm outline-none focus:border-pink-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold">
              새 비밀번호 확인
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="새 비밀번호를 다시 입력해 주세요."
              required
              className="w-full rounded-2xl border border-pink-100 bg-[#FFFCFA] px-4 py-4 text-sm outline-none focus:border-pink-400"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full rounded-2xl bg-pink-400 py-4 font-bold text-white transition hover:bg-pink-500 disabled:opacity-60"
          >
            {isLoading ? '변경 중...' : '비밀번호 변경'}
          </button>
        </form>

        <div className="mt-7 text-center text-sm text-gray-400">
          <Link to="/login" className="font-bold text-pink-500">
            로그인으로 돌아가기
          </Link>
        </div>
      </div>
    </main>
  )
}

export default FindPasswordPage
