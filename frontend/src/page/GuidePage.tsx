import type { ReactElement } from 'react'
import { Link } from 'react-router-dom'

function UserPlusIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M19 8v6" />
      <path d="M22 11h-6" />
    </svg>
  )
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  )
}

function ChatIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z" />
      <path d="M8 9h8" />
      <path d="M8 13h5" />
    </svg>
  )
}

function CheckCircleIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12.5 2.5 2.5 4.5-5" />
    </svg>
  )
}

function ShieldIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M12 3 5 6v5c0 4.5 3 8.5 7 10 4-1.5 7-5.5 7-10V6Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  )
}

function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  )
}

const steps: {
  step: string
  title: string
  description: string
  Icon: (props: { className?: string }) => ReactElement
}[] = [
  {
    step: 'STEP 01',
    title: '10초 만에 가볍게 시작',
    description: '아이디 · 닉네임 · 비밀번호만으로 간단 가입',
    Icon: UserPlusIcon,
  },
  {
    step: 'STEP 02',
    title: '교환글 올리고 찾기',
    description:
      '사진 · 제목 · 희망 굿즈 · 직거래 지역/택배 여부를 적어 등록하고, 홈 탭 · 검색으로 원하는 굿즈를 바로 탐색',
    Icon: SearchIcon,
  },
  {
    step: 'STEP 03',
    title: '1:1 매칭 · 오픈채팅 연결',
    description:
      '교환 신청이 수락되면 당사자끼리만 열리는 카카오톡 오픈채팅 링크로 편하게 배송 · 거래 조율',
    Icon: ChatIcon,
  },
  {
    step: 'STEP 04',
    title: '상호 교환 완료 · 후기',
    description:
      '양쪽 모두 교환 완료를 누르면 거래가 확정되고, 교환터에 따뜻한 후기가 쌓여요',
    Icon: CheckCircleIcon,
  },
]

const safetyTips: { title: string; description: string }[] = [
  {
    title: '개인정보는 필요한 만큼만',
    description:
      '공개 게시글에는 실명 · 주소 · 계좌 같은 민감한 정보를 남기지 말고, 오픈채팅에서도 거래에 꼭 필요한 만큼만 주고받으세요.',
  },
  {
    title: '금전거래는 없어요',
    description:
      'GOODS SWAP은 결제 · 수수료 없는 1:1 맞교환만을 위한 곳이에요. 현금이나 계좌 이체를 요구받으면 거래를 멈춰 주세요.',
  },
  {
    title: '문제가 생겼다면',
    description:
      '부적절한 게시글이나 사용자는 게시글 · 채팅의 신고 기능으로 알려 주시고, 운영자에게는 1:1 문의로 연락해 주세요.',
  },
]

function GuidePage() {
  return (
    <main className="min-h-screen bg-white text-[#1C1A1E]">
      <div className="mx-auto max-w-5xl px-4 pb-20 pt-10 md:px-6 md:pt-16">
        <header className="text-center">
          <p className="text-xs font-bold tracking-[0.18em] text-[#D66A94]">
            GUIDE
          </p>
          <h1 className="mt-3 break-keep text-2xl font-black tracking-tight md:text-4xl">
            GOODS SWAP 이용 가이드
          </h1>
          <p className="mt-3 break-keep text-sm text-gray-500 md:mt-4 md:text-base">
            수수료 0원 · 복잡한 인증 없이 가볍게 1:1로 교환해요
          </p>
        </header>

        <ol className="mt-10 grid gap-3.5 md:mt-14 md:grid-cols-2 md:gap-5">
          {steps.map(({ step, title, description, Icon }) => (
            <li
              key={step}
              className="rounded-3xl border border-gray-100 bg-[#FAF9FB] p-5 md:p-7"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FCE8EF] text-[#D66A94]">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="text-[11px] font-bold tracking-wider text-[#D66A94]">
                  {step}
                </span>
              </div>

              <h2 className="mt-4 break-keep text-base font-extrabold tracking-tight md:text-lg">
                {title}
              </h2>
              <p className="mt-2 break-keep text-sm leading-6 text-gray-500">
                {description}
              </p>
            </li>
          ))}
        </ol>

        <section className="mt-10 rounded-3xl border border-[#F3DCE6] bg-[#FDF6F9] p-5 md:mt-14 md:p-8">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#D66A94]">
              <ShieldIcon className="h-5 w-5" />
            </span>
            <h2 className="text-base font-extrabold tracking-tight md:text-lg">
              안전한 교환 팁
            </h2>
          </div>

          <ul className="mt-5 space-y-4">
            {safetyTips.map((tip) => (
              <li key={tip.title} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D66A94]"
                />
                <div className="min-w-0">
                  <p className="break-keep text-sm font-bold text-[#1C1A1E]">
                    {tip.title}
                  </p>
                  <p className="mt-1 break-keep text-xs leading-5 text-gray-500 md:text-sm md:leading-6">
                    {tip.description}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-10 flex flex-col gap-2.5 md:mt-12 md:flex-row md:justify-center md:gap-3">
          <Link
            to="/"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#D66A94] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#C25C86] md:w-auto"
          >
            지금 둘러보기
            <ArrowRightIcon className="h-4 w-4" />
          </Link>

          <Link
            to="/create"
            className="inline-flex w-full items-center justify-center rounded-full border border-[#E9C6D5] bg-white px-6 py-3.5 text-sm font-bold text-[#D66A94] transition hover:bg-[#FDF4F8] md:w-auto"
          >
            글 올리기
          </Link>

          <Link
            to="/inquiry"
            className="inline-flex w-full items-center justify-center rounded-full border border-gray-200 bg-white px-6 py-3.5 text-sm font-semibold text-gray-600 transition hover:border-gray-300 hover:text-[#1C1A1E] md:w-auto"
          >
            1:1 문의하기
          </Link>
        </div>
      </div>
    </main>
  )
}

export default GuidePage
