import { Link } from 'react-router-dom'

function AccountRecoveryGuide() {
  return (
    <main className="flex min-h-[80vh] items-center justify-center bg-white px-5 py-12">
      <div className="w-full max-w-lg rounded-3xl border border-gray-100 bg-white px-7 py-10 shadow-sm sm:px-10">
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
            아이디 · 비밀번호 찾기 안내
          </h1>

          <p className="mt-3 text-sm leading-6 text-gray-400">
            GOODS SWAP은 개인정보 보호를 위해{' '}
            <strong className="font-bold text-[#1C1A1E]">
              이메일 · 전화번호 · 생년월일
            </strong>
            을 수집하지 않아요. 그래서 자동 찾기 대신 아래 방법으로 도와드리고
            있어요.
          </p>
        </div>

        <div className="mt-8 space-y-4">
          <section className="rounded-2xl border border-gray-100 bg-[#FAF9FB] p-5">
            <p className="text-sm font-black text-[#1C1A1E]">
              1) 1:1 문의하기
            </p>

            <p className="mt-2 text-xs leading-5 text-gray-400">
              연락받을 수 있는 곳과 기억나는 정보를 남겨 주시면 확인 후
              답변드려요.
            </p>

            <Link
              to="/inquiry"
              className="mt-4 flex w-full items-center justify-center rounded-full bg-[#D66A94] px-4 py-4 text-sm font-bold text-white transition hover:bg-[#C25C86]"
            >
              1:1 문의 남기기
            </Link>
          </section>

          <section className="rounded-2xl border border-gray-100 bg-[#FAF9FB] p-5">
            <p className="text-sm font-black text-[#1C1A1E]">
              2) 새 계정으로 시작하기
            </p>

            <p className="mt-2 text-xs leading-5 text-gray-400">
              이메일 없이 아이디·닉네임만으로 바로 다시 시작할 수 있어요.
            </p>

            <Link
              to="/signup"
              className="mt-4 flex w-full items-center justify-center rounded-full border border-[#E9C6D5] bg-white px-4 py-4 text-sm font-bold text-[#D66A94] transition hover:bg-[#FDF4F8]"
            >
              새 계정으로 시작하기
            </Link>
          </section>

          <section className="rounded-2xl border border-gray-100 bg-[#FAF9FB] p-5">
            <p className="text-sm font-black text-[#1C1A1E]">
              3) 로그인으로 돌아가기
            </p>

            <Link
              to="/login"
              className="mt-4 flex w-full items-center justify-center rounded-full border border-gray-200 bg-white px-4 py-4 text-sm font-bold text-gray-500 transition hover:border-gray-300 hover:text-[#1C1A1E]"
            >
              로그인으로 돌아가기
            </Link>
          </section>
        </div>

        <p className="mt-6 text-center text-xs leading-5 text-gray-400">
          기존 이메일 회원은 로그인 화면의 아이디 칸에 가입한 이메일을 그대로
          입력해 로그인할 수 있어요.
        </p>
      </div>
    </main>
  )
}

export default AccountRecoveryGuide
