import { Link } from 'react-router-dom'
import { CONTACT_EMAIL } from '../config/api'

function PrivacyPage() {
  return (
    <main className="min-h-[80vh] bg-white px-5 py-12">
      <div className="mx-auto max-w-3xl rounded-3xl border border-gray-100 bg-white px-6 py-10 shadow-sm sm:px-10">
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

          <h1 className="mt-6 text-2xl font-black text-[#1C1A1E]">
            개인정보처리방침
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            시행일: 2026년 12월 30일
          </p>
        </div>

        <div className="mt-9 space-y-8 text-sm leading-relaxed text-gray-600">
          <p className="rounded-2xl bg-[#FDF4F8] px-5 py-4 font-medium text-[#7A6470]">
            GOODS SWAP(이하 ‘서비스’)는 비영리·무료 1:1 캐릭터 굿즈 교환
            플랫폼으로서, 이용자의 개인정보를 개인정보 보호법에 따라 최소한으로
            수집하고 안전하게 처리합니다. 회원가입 시에는 아이디·닉네임·비밀번호만
            받으며, 이메일·생년월일·전화번호는 수집하지 않습니다.
          </p>

          <section>
            <h2 className="mb-3 text-base font-black text-[#1C1A1E]">
              1. 처리하는 개인정보
            </h2>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong>회원가입·로그인(필수)</strong>: 아이디, 닉네임,
                비밀번호(BCrypt 단방향 해시로만 저장). 회원가입 시 이메일·생년월일·
                전화번호는 받지 않습니다.
              </li>
              <li>
                <strong>기존 이메일 가입 회원(로그인 호환)</strong>: 개편 전
                이메일로 가입한 기존 회원의 이메일·생년월일은 기존 계정으로
                로그인할 수 있도록 유지되며, 새로 가입하는 회원에게는 수집하지
                않습니다.
              </li>
              <li>
                <strong>프로필 설정(선택)</strong>: 프로필 사진, 카카오톡
                오픈채팅 링크(https://open.kakao.com/ 로 시작하는 주소)
              </li>
              <li>
                <strong>게시글·교환 신청·매칭</strong>: 게시글(제목, 카테고리,
                굿즈 상태, 원하는 굿즈, 설명, 교환 방식, 발송 방식, 거래 지역,
                첨부 이미지), 교환 신청(신청 굿즈, 상태, 메시지, 첨부 이미지),
                매칭 정보, 양쪽 교환 완료 클릭 여부 및 거래 완료 시각
              </li>
              <li>
                <strong>찜·키워드 알림</strong>: 찜한 게시글, 관심 키워드
              </li>
              <li>
                <strong>후기·신고·알림</strong>: 교환 후기(별점·내용),
                게시글 신고(사유·상세 내용), 서비스 내 알림 내역
              </li>
              <li>
                <strong>카카오톡 오픈채팅 링크(매칭 연결)</strong>: 매칭이
                확정된 당사자에게만 서로의 카카오톡 오픈채팅 링크를 연결해
                주며, GOODS SWAP은 자체 채팅 기능을 제공하지 않고 대화
                내용과 배송지(주소·연락처)를 저장하지 않습니다. 대화는
                카카오톡 오픈채팅에서 이루어집니다.
              </li>
              <li>
                <strong>자동 수집·브라우저 저장(localStorage)</strong>: 로그인
                유지용 JWT 토큰, 로그인한 사용자 요약 정보(아이디·닉네임·프로필
                사진·권한·카카오톡 오픈채팅 링크, 기존 이메일 회원의 경우 이메일),
                찜·알림 상태 등 화면 편의를 위한 정보가 브라우저의 로컬 저장소에
                저장됩니다.
              </li>
              <li>
                <strong>수집하지 않는 정보</strong>: 이메일, 생년월일, 실명,
                전화번호, 집 주소, 결제·카드·계좌 정보, 주민등록번호는
                회원가입·서비스 이용 과정에서 수집하지 않습니다. 또한 서비스 내
                채팅 대화 내용과 배송지(주소·연락처)를 저장하지 않으며, 대화는
                매칭 확정 후 당사자 간 카카오톡 오픈채팅에서 이루어집니다.
                서비스는 결제·배송을 대행하지 않으며, 굿즈 발송은 교환 당사자
                간에 직접 이루어집니다.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="mb-3 text-base font-black text-[#1C1A1E]">
              2. 처리 목적
            </h2>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                회원 식별, 로그인·회원가입 등 계정 관리 및 부정 이용 방지
              </li>
              <li>
                1:1 굿즈 교환 게시글·교환 신청·매칭·교환 후기·신뢰 배지 제공
                및 매칭 확정 당사자 간 카카오톡 오픈채팅 링크 연결
              </li>
              <li>
                찜·관심 키워드 기반 새 글 알림, 신고 누적에 따른 제재 알림 등
                서비스 내 알림 제공
              </li>
              <li>
                게시글 신고·분쟁 처리, 자동 제재 등 운영정책 이행 및 운영자 문의
                응대
              </li>
            </ul>
          </section>

          <section>
            <h2 className="mb-3 text-base font-black text-[#1C1A1E]">
              3. 보유 기간
            </h2>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                회원의 개인정보는 회원 탈퇴 또는 삭제 요청 시 지체 없이
                파기합니다.
              </li>
              <li>
                회원 탈퇴는 마이페이지의 <strong>회원탈퇴</strong> 기능으로 직접
                할 수 있으며, 탈퇴 시 계정 정보(아이디·닉네임·비밀번호 해시·
                프로필 사진·카카오톡 오픈채팅 링크, 기존 이메일 가입 회원의 경우
                이메일·생년월일)는 즉시 삭제됩니다. 다만
                회원이 작성한 게시글·교환 신청·매칭·후기 등은 닉네임과 함께
                남아 있을 수 있으므로, 해당 정보의 삭제를 원하는 경우 운영자
                이메일로 요청해 주세요.
              </li>
              <li>
                신고·제재 기록 등 부정 이용 방지와 분쟁 대응에 필요한 정보는
                목적 달성에 필요한 최소 범위·기간 동안만 안전하게 보관한 뒤
                파기합니다.
              </li>
              <li>
                서비스는 무료 개인 교환 플랫폼으로 결제 기능을 제공하지 않으며,
                전자상거래법상 계약·대금결제 기록 보관 의무가 적용되는 거래를
                처리하지 않습니다.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="mb-3 text-base font-black text-[#1C1A1E]">
              4. 개인정보의 제3자 제공
            </h2>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                서비스는 원칙적으로 이용자의 동의 없이 개인정보를 제3자에게
                제공하지 않습니다. 다만 법령에 따라 수사기관 등이 적법한 절차로
                요구하는 경우에는 해당 법령이 정한 범위에서 제공할 수 있습니다.
              </li>
              <li>
                매칭이 완료되면 교환 당사자 두 사람만 서로의 카카오톡
                오픈채팅 링크를 볼 수 있습니다. 오픈채팅 링크는 본인과 매칭이
                확정된 상대방에게만 제공됩니다. 대화 내용과 배송지(주소·연락처)는
                서비스에 저장되지 않고, 그 밖의 제3자에게 공개되지 않습니다.
              </li>
              <li>
                교환터(<span className="font-mono">/shop/:userId</span>)는
                비로그인 포함 누구나 볼 수 있는 공개 페이지로, 닉네임·프로필
                사진·활성 게시글·교환 후기·신뢰 배지만 표시됩니다. 아이디,
                이메일, 비밀번호, 생년월일, 제재 이력, 카카오톡 오픈채팅 링크는
                공개되지 않습니다.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="mb-3 text-base font-black text-[#1C1A1E]">
              5. 처리 위탁 및 국외 이전(호스팅)
            </h2>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                서비스는 안정적인 운영을 위해 프론트엔드 호스팅에{' '}
                <strong>Vercel</strong>, 백엔드와 PostgreSQL 데이터베이스
                호스팅에 <strong>Railway</strong>를 이용합니다.
              </li>
              <li>
                이 과정에서 이용자의 정보가 해외에 위치한 서버에 저장·전송될 수
                있으며, 해당 사업자는 서비스 제공 및 운영 목적 외에는 정보를
                사용하지 않습니다.
              </li>
              <li>
                해외 서버로의 전송을 원치 않으시는 경우 서비스 이용을 중단하거나
                아래 문의처로 삭제를 요청할 수 있습니다.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="mb-3 text-base font-black text-[#1C1A1E]">
              6. 파기 방법
            </h2>
            <p>
              전자적 파일 형태로 저장된 개인정보는 복구할 수 없는 방법으로 영구
              삭제합니다.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-base font-black text-[#1C1A1E]">
              7. 이용자의 권리
            </h2>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                이용자는 언제든지 자신의 개인정보에 대한 열람·정정·삭제·처리정지
                및 회원 탈퇴를 요청할 수 있습니다.
              </li>
              <li>
                닉네임·프로필 사진·카카오톡 오픈채팅 링크는 마이페이지에서
                직접 수정할 수 있고, 회원 탈퇴는 마이페이지의 회원탈퇴 기능으로
                직접 진행할 수 있습니다. 그 밖의 요청은 아래 문의 이메일로
                접수해 주세요.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="mb-3 text-base font-black text-[#1C1A1E]">
              8. 안전성 확보 조치
            </h2>
            <ul className="list-disc space-y-1 pl-5">
              <li>모든 통신은 HTTPS로 암호화하여 전송합니다.</li>
              <li>
                비밀번호는 BCrypt 단방향 암호화 방식으로 저장하며, 원문은
                저장하지 않습니다.
              </li>
              <li>
                로그인 인증은 JWT 토큰 기반으로 처리하고, 게시글·매칭·관리자
                기능은 본인·작성자·매칭 당사자·관리자 등 권한이 있는
                사용자만 접근할 수 있도록 제한합니다.
              </li>
              <li>
                카카오톡 오픈채팅 링크는 https://open.kakao.com/ 로 시작하는
                HTTPS 주소만 등록할 수 있으며, http://·javascript:·다른 도메인
                주소는 서버와 화면 양쪽에서 차단합니다.
              </li>
              <li>
                JWT 비밀키, 데이터베이스 비밀번호 등 주요 비밀 정보는 서버
                환경변수로 분리하여 관리합니다.
              </li>
              <li>
                비로그인 사용자가 접근할 수 있는 공개 API와 교환터 응답에는
                아이디·이메일·생년월일·제재 정보 및 카카오톡 오픈채팅 링크를
                포함하지 않습니다.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="mb-3 text-base font-black text-[#1C1A1E]">
              9. 개인정보 문의처
            </h2>
            <p>
              개인정보 처리에 관한 문의·열람·삭제 요청은 아래 이메일로 연락해
              주세요.
            </p>
            <p className="mt-2">
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="font-bold text-[#D66A94] underline hover:text-[#B8507A]"
              >
                {CONTACT_EMAIL}
              </a>
            </p>
            <p className="mt-3 text-gray-400">
              본 방침은 2026년 12월 30일부터 시행됩니다.
            </p>
          </section>
        </div>

        <div className="mt-10 flex justify-center">
          <Link
            to="/"
            className="rounded-full bg-[#D66A94] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#C25C86]"
          >
            홈으로 돌아가기
          </Link>
        </div>
      </div>
    </main>
  )
}

export default PrivacyPage
