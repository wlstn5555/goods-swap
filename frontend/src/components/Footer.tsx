import { Link } from 'react-router-dom'
import { CONTACT_EMAIL } from '../config/api'

function Footer() {
  return (
    <footer className="border-t border-gray-100 bg-[#FAFAFB] px-5 pb-24 pt-8 text-center text-xs text-gray-500 md:pb-8">
      <div className="mx-auto max-w-7xl">
        <p className="flex items-center justify-center gap-1.5 text-base font-black tracking-tight text-[#1C1A1E]">
          GOODS SWAP
          <span
            aria-hidden="true"
            className="mt-0.5 inline-block h-1.5 w-1.5 rounded-full bg-[#E78BAE]"
          />
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm font-semibold text-gray-500">
          <Link to="/terms" className="transition hover:text-[#1C1A1E]">
            이용약관
          </Link>

          <span className="text-gray-200">|</span>

          <Link to="/privacy" className="transition hover:text-[#1C1A1E]">
            개인정보처리방침
          </Link>

          <span className="text-gray-200">|</span>

          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="transition hover:text-[#1C1A1E]"
          >
            운영자 문의
          </a>
        </div>

        <p className="mt-3 leading-relaxed">
          비공식 팬 굿즈 1:1 교환 플랫폼 · 결제/수수료 없음
        </p>

        <p className="mt-1">© 2026 GOODS SWAP. All rights reserved.</p>
      </div>
    </footer>
  )
}

export default Footer
