import { Link } from 'react-router-dom'
import { CONTACT_EMAIL } from '../config/api'

function Footer() {
  return (
    <footer className="border-t border-pink-100 bg-white px-5 pb-24 pt-8 text-center text-xs text-gray-400 md:pb-8">
      <div className="mx-auto max-w-7xl">
        <p className="text-base font-black tracking-tight text-[#E78BAE]">
          GOODS SWAP ♡
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm font-bold text-[#51434A]">
          <Link to="/terms" className="transition hover:text-[#E78BAE]">
            이용약관
          </Link>

          <span className="text-pink-200">|</span>

          <Link to="/privacy" className="transition hover:text-[#E78BAE]">
            개인정보처리방침
          </Link>

          <span className="text-pink-200">|</span>

          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="transition hover:text-[#E78BAE]"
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
