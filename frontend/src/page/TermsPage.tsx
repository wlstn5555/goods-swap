import { Link } from 'react-router-dom'
import { CONTACT_EMAIL } from '../config/api'

function TermsPage() {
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

          <h1 className="mt-6 text-2xl font-black text-[#1C1A1E]">이용약관</h1>

          <p className="mt-2 text-sm text-gray-400">
            시행일: 2026년 12월 30일
          </p>
        </div>

        <div className="mt-9 space-y-8 text-sm leading-relaxed text-gray-600">
          <section>
            <h2 className="mb-3 text-base font-black text-[#1C1A1E]">
              제1조 (목적)
            </h2>
            <p>
              본 약관은 GOODS SWAP(이하 “서비스”)이 제공하는 무료 1:1 굿즈 교환
              게시판 및 관련 기능의 이용 조건과 절차, 회원과 서비스의 권리·의무
              및 책임 사항을 정하는 것을 목적으로 합니다.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-base font-black text-[#1C1A1E]">
              제2조 (비공식 팬 플랫폼)
            </h2>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                서비스는 캐릭터·아이돌·애니메이션·쿠지 굿즈를 사랑하는 팬들이
                자발적으로 운영하는 <strong>비공식 팬 커뮤니티</strong>입니다.
              </li>
              <li>
                특정 애니메이션, 캐릭터, 아이돌, 브랜드, 제작사와 공식 제휴·후원
                관계가 없으며, 모든 상표권·저작권은 각 권리자에게 있습니다.
              </li>
              <li>
                서비스 내 거래는 <strong>결제·수수료 없이</strong> 회원 간
                1:1 맞교환만을 전제로 합니다.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="mb-3 text-base font-black text-[#1C1A1E]">
              제3조 (회원가입 및 계정)
            </h2>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                회원은 아이디, 닉네임, 비밀번호를 입력하고 본 약관 및
                개인정보처리방침에 동의하여 가입할 수 있습니다. 회원가입 시
                이메일·생년월일·전화번호는 수집하지 않습니다.
              </li>
              <li>
                개편 전 이메일·생년월일로 가입한 기존 회원은 기존 계정 그대로
                로그인할 수 있습니다.
              </li>
              <li>
                계정 정보(비밀번호 포함)의 관리 책임은 회원 본인에게 있으며,
                타인에게 양도하거나 대여할 수 없습니다.
              </li>
              <li>
                타인의 정보를 도용하거나 허위 정보로 가입한 경우 서비스 이용이
                제한될 수 있습니다.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="mb-3 text-base font-black text-[#1C1A1E]">
              제4조 (서비스 내용 및 교환 거래)
            </h2>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                서비스는 회원이 굿즈 교환 게시글을 등록하고, 교환 신청·수락·
                카카오톡 오픈채팅 연결·상호 교환 완료·후기 작성까지 진행할 수
                있는 게시판과 기능을 제공합니다.
              </li>
              <li>
                서비스는 자체 채팅 기능을 제공하지 않으며, 교환이 성사된 당사자
                두 사람에게만 서로의 카카오톡 오픈채팅 링크를 연결합니다.
              </li>
              <li>
                서비스는 회원 간 교환 거래의 <strong>중개 및 소통 창구</strong>를
                제공할 뿐, 거래 당사자가 아니며 결제·에스크로·배송·환불 업무를
                수행하지 않습니다.
              </li>
              <li>
                굿즈의 상태, 정품 여부, 포장·발송, 분실·파손 등 교환 과정에서
                발생하는 모든 문제의 책임은 거래 당사자 간에 해결합니다.
              </li>
              <li>
                회원은 교환 전 상대방의 후기·신뢰 배지·교환터 정보를 확인하고,
                충분한 소통 후 교환 여부를 결정해야 합니다.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="mb-3 text-base font-black text-[#1C1A1E]">
              제5조 (금지 행위)
            </h2>
            <p>회원은 다음 행위를 할 수 없습니다.</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>사기, 허위 매물 등록, 실제와 다른 굿즈의 교환 시도</li>
              <li>가품·비공식 굿즈를 정품으로 속여 교환하는 행위</li>
              <li>
                현금 거래, 계좌 이체, 서비스가 연결하는 카카오톡 오픈채팅 외의
                외부 연락처(개인 메신저·SNS 등) 유도
              </li>
              <li>욕설, 비매너 행위, 도배·광고성 게시글 등록</li>
              <li>타인의 사진·후기·게시글 도용</li>
              <li>신고 기능을 악용한 허위 신고 반복</li>
              <li>서비스 운영을 방해하거나 관련 법령을 위반하는 행위</li>
            </ul>
          </section>

          <section>
            <h2 className="mb-3 text-base font-black text-[#1C1A1E]">
              제6조 (신고 및 자동 제재)
            </h2>
            <p>
              서비스는 안전한 교환 환경을 위해 신고 누적 건수에 따라 아래와 같이
              자동으로 제재합니다. 세부 기준은{' '}
              <a
                href="https://github.com/wlstn5555/goods-swap/blob/main/docs/OPERATING_POLICY.md"
                target="_blank"
                rel="noreferrer"
                className="font-bold text-[#D66A94] underline hover:text-[#B8507A]"
              >
                운영정책
              </a>
              에 따르며, 모든 제재 결과는 회원에게 알림으로 안내됩니다.
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>
                게시글 신고 <strong>3건 이상</strong>: 숨김 처리(목록·상세 노출
                제외, 교환 신청 차단)
              </li>
              <li>
                게시글 신고 <strong>5건 이상</strong>: 삭제 처리 및 작성자 위반
                횟수 1회 증가
              </li>
              <li>
                삭제 누적 위반 <strong>3회 이상</strong>: 계정 7일 정지
              </li>
              <li>
                삭제 누적 위반 <strong>5회 이상</strong>: 계정 영구 정지
              </li>
            </ul>
            <p className="mt-2">
              제재에 이의가 있는 회원은 제재일로부터 7일 이내 서비스 내{' '}
              <Link
                to="/inquiry"
                className="font-bold text-[#D66A94] underline hover:text-[#B8507A]"
              >
                1:1 문의
              </Link>
              또는 운영자 이메일로 이의제기를 접수할 수 있으며, 운영자가
              오신고 또는 과잉 제재로 확인한 경우 게시글 복구·계정 제한 해제
              등의 조치를 합니다.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-base font-black text-[#1C1A1E]">
              제7조 (서비스의 변경·중단 및 책임의 제한)
            </h2>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                서비스는 무료로 운영되며, 운영 사정에 따라 기능을 변경하거나
                서비스를 중단할 수 있습니다.
              </li>
              <li>
                천재지변, 통신 장애, 시스템 점검 등 불가피한 사유로 서비스가
                일시 중단될 수 있습니다.
              </li>
              <li>
                서비스는 회원 간 거래 당사자로서 발생한 분쟁·손해에 대하여 책임을
                지지 않으며, 회원은 관련 법령과 상호 신뢰를 바탕으로 분쟁을
                해결해야 합니다.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="mb-3 text-base font-black text-[#1C1A1E]">
              제8조 (약관의 변경)
            </h2>
            <p>
              본 약관은 필요 시 개정할 수 있으며, 변경되는 경우 시행일 전에
              서비스 화면을 통해 공지합니다. 변경된 약관의 시행일 이후에도
              서비스를 계속 이용하는 경우 변경 사항에 동의한 것으로 봅니다.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-base font-black text-[#1C1A1E]">
              제9조 (문의)
            </h2>
            <p>
              약관 및 서비스 이용에 관한 문의는 서비스 내{' '}
              <Link
                to="/inquiry"
                className="font-bold text-[#D66A94] underline hover:text-[#B8507A]"
              >
                1:1 문의
              </Link>
              또는 아래 이메일로 연락해 주세요.
            </p>
            <p className="mt-2">
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="font-bold text-[#D66A94] underline hover:text-[#B8507A]"
              >
                {CONTACT_EMAIL}
              </a>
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

export default TermsPage
