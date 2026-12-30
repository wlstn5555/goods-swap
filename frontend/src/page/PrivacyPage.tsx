import { Link } from 'react-router-dom'
import { CONTACT_EMAIL } from '../config/api'

function PrivacyPage() {
  return (
    <main className="min-h-[80vh] bg-[#FFF9F5] px-5 py-12">
      <div className="mx-auto max-w-3xl rounded-[32px] border border-pink-100 bg-white px-6 py-10 shadow-sm sm:px-10">
        <div className="text-center">
          <Link to="/" className="text-2xl font-black text-[#E78BAE]">
            GOODS SWAP
          </Link>

          <h1 className="mt-6 text-2xl font-black text-[#51434A]">
            개인정보처리방침
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            시행일: 2026년 12월 30일
          </p>
        </div>

        <div className="mt-9 space-y-8 text-sm leading-relaxed text-[#51434A]">
          <section>
            <h2 className="mb-3 text-base font-black text-[#51434A]">
              1. 총칙
            </h2>
            <p>
              GOODS SWAP(이하 “서비스”)은 회원의 개인정보를 중요하게 생각하며,
              「개인정보 보호법」 등 관련 법령에 따라 개인정보를 수집·이용·보관·
              파기합니다. 본 방침은 서비스가 어떤 정보를 수집하고 어떻게
              이용·보호하는지 안내합니다.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-base font-black text-[#51434A]">
              2. 수집하는 개인정보 항목
            </h2>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong>회원가입 시(필수)</strong>: 이메일, 닉네임, 생년월일,
                비밀번호(암호화된 해시로만 저장)
              </li>
              <li>
                <strong>프로필 설정(선택)</strong>: 프로필 사진
              </li>
              <li>
                <strong>서비스 이용 과정에서 생성·수집되는 정보</strong>: 교환
                게시글, 교환 신청, 찜·관심 키워드, 채팅 메시지, 운송장 정보,
                거래 완료·후기, 신고 내역, 알림 내역
              </li>
              <li>
                <strong>자동 수집 정보</strong>: 로그인 유지용 토큰(브라우저
                저장소), 푸시 알림 토큰, 접속 기록·기기·브라우저 정보 등 서비스
                제공 과정에서 자동으로 생성되는 정보
              </li>
            </ul>
          </section>

          <section>
            <h2 className="mb-3 text-base font-black text-[#51434A]">
              3. 개인정보의 수집·이용 목적
            </h2>
            <ul className="list-disc space-y-1 pl-5">
              <li>회원 식별, 로그인·회원가입 등 계정 관리</li>
              <li>
                굿즈 교환 게시글·교환 신청·채팅·후기 등 서비스 기능 제공
              </li>
              <li>신고 접수, 자동 제재 및 운영정책 이행, 제재 알림 발송</li>
              <li>관심 키워드·새 글·채팅 등 알림 발송</li>
              <li>운영자 문의 응대 및 서비스 개선·오류 대응</li>
            </ul>
          </section>

          <section>
            <h2 className="mb-3 text-base font-black text-[#51434A]">
              4. 보관 및 파기
            </h2>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                회원의 개인정보는 회원 탈퇴 또는 수집·이용 목적 달성 시 지체 없이
                파기합니다.
              </li>
              <li>
                회원 탈퇴는 마이페이지의 <strong>회원탈퇴</strong> 기능을 통해
                직접 진행할 수 있으며, 계정 삭제·개인정보 삭제를 원하는 경우
                운영자 이메일({CONTACT_EMAIL})로 요청해도 처리합니다.
              </li>
              <li>
                다만 신고·제재 기록 등 분쟁 대응과 관련 법령상 보관이 필요한
                정보는 해당 법령에서 정한 기간 동안 안전하게 보관한 뒤
                파기합니다.
              </li>
              <li>
                전자적 파일 형태의 정보는 복구할 수 없는 방법으로 삭제합니다.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="mb-3 text-base font-black text-[#51434A]">
              5. 제3자 제공
            </h2>
            <p>
              서비스는 회원의 개인정보를 원칙적으로 제3자에게 제공하지 않습니다.
              다만 법령에 따라 수사기관 등이 적법한 절차로 요구하는 경우에는 해당
              법령이 정한 범위에서 제공할 수 있습니다.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-base font-black text-[#51434A]">
              6. 처리 위탁 및 국외 이전 가능성
            </h2>
            <p>
              서비스는 안정적인 운영을 위해 클라우드 호스팅, 데이터베이스, 푸시
              알림 등 외부 서비스(예: 웹 호스팅, PostgreSQL 호스팅, Firebase 푸시
              알림)를 이용하며, 이 과정에서 해당 사업자의 국내외 서버에
              개인정보가 저장·처리될 수 있습니다. 위탁·이전에 관한 자세한 사항은
              아래 문의 이메일로 요청하시면 안내해 드립니다.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-base font-black text-[#51434A]">
              7. 이용자의 권리
            </h2>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                회원은 언제든지 자신의 개인정보를 조회·수정하거나 삭제·처리정지를
                요청할 수 있습니다.
              </li>
              <li>
                닉네임·프로필 사진 등은 마이페이지에서 직접 수정할 수 있으며,
                그 밖의 열람·정정·삭제 요청은 운영자 이메일로 접수할 수 있습니다.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="mb-3 text-base font-black text-[#51434A]">
              8. 안전성 확보 조치
            </h2>
            <ul className="list-disc space-y-1 pl-5">
              <li>비밀번호는 BCrypt 방식으로 암호화하여 저장합니다.</li>
              <li>
                로그인 인증은 JWT 토큰 기반으로 처리하며, 비밀번호 원문은 저장하지
                않습니다.
              </li>
              <li>
                개인정보에 접근할 수 있는 권한은 필요한 범위로 제한합니다.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="mb-3 text-base font-black text-[#51434A]">
              9. 쿠키·로컬 저장소
            </h2>
            <p>
              서비스는 로그인 상태 유지와 화면 설정을 위해 브라우저의 로컬
              저장소(localStorage)에 로그인 토큰·사용자 정보를 저장합니다. 브라우저
              설정에서 저장소를 삭제하면 로그인이 해제됩니다.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-base font-black text-[#51434A]">
              10. 개인정보 보호 문의
            </h2>
            <p>
              개인정보 처리에 관한 문의·요청은 아래 이메일로 연락해 주세요.
            </p>
            <p className="mt-2">
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="font-bold text-[#E78BAE] underline"
              >
                {CONTACT_EMAIL}
              </a>
            </p>
          </section>
        </div>

        <div className="mt-10 flex justify-center">
          <Link
            to="/"
            className="rounded-full bg-[#FCE8EF] px-6 py-3 text-sm font-bold text-pink-600 transition hover:bg-pink-100"
          >
            홈으로 돌아가기
          </Link>
        </div>
      </div>
    </main>
  )
}

export default PrivacyPage
