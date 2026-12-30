import { Link } from 'react-router-dom'
import { CONTACT_EMAIL } from '../config/api'

const MAIL_SUBJECT = '[GOODS SWAP] 계정 확인 문의'

const MAIL_BODY = [
  '안녕하세요, GOODS SWAP 계정 확인을 문의드립니다.',
  '',
  '기억나는 닉네임 : ',
  '가입 대략 시점 : ',
  '작성한 글 제목 등 : ',
].join('\n')

function AccountRecoveryGuide() {
  const mailtoHref = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
    MAIL_SUBJECT,
  )}&body=${encodeURIComponent(MAIL_BODY)}`

  return (
    <main className="flex min-h-[80vh] items-center justify-center bg-[#FFF9F5] px-5 py-12">
      <div className="w-full max-w-lg rounded-[32px] border border-pink-100 bg-white px-7 py-10 shadow-sm sm:px-10">
        <div className="text-center">
          <Link
            to="/"
            className="text-3xl font-black tracking-tight text-[#E78BAE]"
          >
            GOODS SWAP
          </Link>

          <h1 className="mt-8 text-2xl font-black text-[#51434A]">
            아이디 · 비밀번호 찾기 안내
          </h1>

          <p className="mt-3 text-sm leading-6 text-gray-400">
            GOODS SWAP은 개인정보 보호를 위해{' '}
            <strong className="font-bold text-[#51434A]">
              이메일 · 전화번호 · 생년월일
            </strong>
            을 수집하지 않아요. 그래서 자동 찾기 대신 아래 방법으로 도와드리고
            있어요.
          </p>
        </div>

        <div className="mt-8 space-y-4">
          <section className="rounded-2xl border border-pink-100 bg-[#FFFCFA] p-5">
            <p className="text-sm font-black text-[#51434A]">
              1) 운영자에게 문의하기
            </p>

            <p className="mt-2 text-xs leading-5 text-gray-400">
              기억나는 닉네임, 가입 대략 시점, 작성한 글 제목 등을 메일에 적어
              보내 주시면 계정 확인을 도와드려요.
            </p>

            <a
              href={mailtoHref}
              className="mt-4 flex w-full items-center justify-center rounded-2xl bg-pink-400 px-4 py-4 text-sm font-bold text-white transition hover:bg-pink-500"
            >
              {CONTACT_EMAIL}로 문의하기
            </a>
          </section>

          <section className="rounded-2xl border border-pink-100 bg-[#FFFCFA] p-5">
            <p className="text-sm font-black text-[#51434A]">
              2) 새 계정으로 시작하기
            </p>

            <p className="mt-2 text-xs leading-5 text-gray-400">
              이메일 없이 아이디·닉네임만으로 바로 다시 시작할 수 있어요.
            </p>

            <Link
              to="/signup"
              className="mt-4 flex w-full items-center justify-center rounded-2xl border border-pink-200 bg-white px-4 py-4 text-sm font-bold text-pink-500 transition hover:bg-[#FFF5F8]"
            >
              새 계정으로 시작하기
            </Link>
          </section>

          <section className="rounded-2xl border border-pink-100 bg-[#FFFCFA] p-5">
            <p className="text-sm font-black text-[#51434A]">
              3) 로그인으로 돌아가기
            </p>

            <Link
              to="/login"
              className="mt-4 flex w-full items-center justify-center rounded-2xl border border-pink-100 bg-white px-4 py-4 text-sm font-bold text-gray-400 transition hover:bg-[#FFF5F8]"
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
