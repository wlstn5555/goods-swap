
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { findUserEmail } from '../utils/authStorage'

function FindIdPage() {
  const [nickname, setNickname] = useState('')
  const [birthDate, setBirthDate] = useState('')
  const [foundEmail, setFoundEmail] = useState<string | null>(null)
  const [searched, setSearched] = useState(false)

  const handleFindId = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (!nickname.trim() || !birthDate) {
      alert('닉네임과 생년월일을 입력해 주세요.')
      return
    }

    const email = findUserEmail(nickname, birthDate)

    setFoundEmail(email)
    setSearched(true)
  }

  return (
    <main className="flex min-h-[80vh] items-center justify-center bg-[#FFF9F5] px-5 py-12">
      <div className="w-full max-w-md rounded-[32px] border border-pink-100 bg-white px-7 py-10 shadow-sm sm:px-10">
        <div className="text-center">
          <Link to="/" className="text-3xl font-black text-[#E78BAE]">
            GOODS SWAP
          </Link>

          <h1 className="mt-8 text-2xl font-black text-[#51434A]">
            아이디 찾기
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            가입할 때 입력한 닉네임과 생년월일을 입력해 주세요.
          </p>
        </div>

        <form onSubmit={handleFindId} className="mt-8 space-y-5">
          <div>
            <label className="mb-2 block text-sm font-bold">
              닉네임
            </label>

            <input
              value={nickname}
              onChange={(e) => {
                setNickname(e.target.value)
                setSearched(false)
              }}
              placeholder="가입한 닉네임"
              required
              className="w-full rounded-2xl border border-pink-100 bg-[#FFFCFA] px-4 py-4 text-sm outline-none focus:border-pink-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold">
              생년월일
            </label>

            <input
              type="date"
              value={birthDate}
              onChange={(e) => {
                setBirthDate(e.target.value)
                setSearched(false)
              }}
              required
              className="w-full rounded-2xl border border-pink-100 bg-[#FFFCFA] px-4 py-4 text-sm outline-none focus:border-pink-400"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-2xl bg-pink-400 py-4 font-bold text-white transition hover:bg-pink-500"
          >
            아이디 찾기
          </button>
        </form>

        {searched && (
          <div className="mt-6 rounded-2xl bg-[#FFF5F8] p-5 text-center">
            {foundEmail ? (
              <>
                <p className="text-sm text-gray-500">
                  가입된 이메일을 찾았어요!
                </p>
                <p className="mt-2 text-lg font-bold text-pink-600">
                  {foundEmail}
                </p>
              </>
            ) : (
              <p className="text-sm font-medium text-red-500">
                일치하는 가입 정보를 찾을 수 없어요.
              </p>
            )}
          </div>
        )}

        <div className="mt-7 text-center text-sm text-gray-400">
          <Link to="/login" className="font-bold text-pink-500">
            로그인으로 돌아가기
          </Link>
        </div>
      </div>
    </main>
  )
}

export default FindIdPage
