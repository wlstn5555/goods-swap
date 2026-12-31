import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { createInquiry, type InquiryCategory } from '../utils/inquiryApi'

const CATEGORY_OPTIONS: { value: InquiryCategory; label: string }[] = [
  { value: 'ACCOUNT_FIND', label: '아이디 찾기' },
  { value: 'PASSWORD_RESET', label: '비밀번호 분실' },
  { value: 'REPORT', label: '신고/제재' },
  { value: 'OTHER', label: '기타' },
]

const CONTACT_MAX_LENGTH = 200
const NICKNAME_MAX_LENGTH = 100
const CONTENT_MAX_LENGTH = 2000

function InquiryPage() {
  const [category, setCategory] = useState<InquiryCategory | ''>('')
  const [contact, setContact] = useState('')
  const [nickname, setNickname] = useState('')
  const [content, setContent] = useState('')

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [isDone, setIsDone] = useState(false)

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    const trimmedContact = contact.trim()
    const trimmedNickname = nickname.trim()
    const trimmedContent = content.trim()

    if (!category) {
      setErrorMessage('문의 유형을 선택해 주세요.')
      return
    }

    if (!trimmedContact) {
      setErrorMessage('답변받을 연락처를 입력해 주세요.')
      return
    }

    if (trimmedContact.length > CONTACT_MAX_LENGTH) {
      setErrorMessage('연락처는 200자 이하로 입력해 주세요.')
      return
    }

    if (trimmedNickname.length > NICKNAME_MAX_LENGTH) {
      setErrorMessage('기억나는 닉네임 / 아이디는 100자 이하로 입력해 주세요.')
      return
    }

    if (!trimmedContent) {
      setErrorMessage('문의 내용을 입력해 주세요.')
      return
    }

    if (trimmedContent.length > CONTENT_MAX_LENGTH) {
      setErrorMessage('문의 내용은 2000자 이하로 입력해 주세요.')
      return
    }

    setIsSubmitting(true)
    setErrorMessage('')

    try {
      await createInquiry({
        category,
        contact: trimmedContact,
        nickname: trimmedNickname,
        content: trimmedContent,
      })

      setIsDone(true)
    } catch (error) {
      console.error('1:1 문의 접수 실패:', error)
      setErrorMessage(
        error instanceof Error
          ? error.message
          : '문의 접수에 실패했어요. 잠시 후 다시 시도해 주세요.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isDone) {
    return (
      <main className="flex min-h-[80vh] items-center justify-center bg-white px-5 py-12">
        <div className="w-full max-w-lg rounded-3xl border border-gray-100 bg-white px-7 py-12 text-center shadow-sm sm:px-10">
          <p className="text-5xl">💌</p>

          <h1 className="mt-6 text-2xl font-black text-[#1C1A1E]">
            문의가 접수됐어요!
          </h1>

          <p className="mt-3 text-sm leading-6 text-gray-400">
            남겨 주신 연락처로 확인 후 답변드릴게요.
            <br />
            운영자가 확인하는 대로 순차적으로 처리되고 있어요.
          </p>

          <div className="mt-8 flex flex-col gap-3">
            <Link
              to="/"
              className="flex w-full items-center justify-center rounded-full bg-[#D66A94] px-4 py-4 text-sm font-bold text-white transition hover:bg-[#C25C86]"
            >
              홈으로
            </Link>

            <Link
              to="/login"
              className="flex w-full items-center justify-center rounded-full border border-[#E9C6D5] bg-white px-4 py-4 text-sm font-bold text-[#D66A94] transition hover:bg-[#FDF4F8]"
            >
              로그인으로
            </Link>
          </div>
        </div>
      </main>
    )
  }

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
            1:1 문의하기
          </h1>

          <p className="mt-3 text-sm leading-6 text-gray-400">
            운영자 이메일을 공개하지 않고도 안전하게 문의를 남길 수 있어요.
            입력하신 연락처로 확인 후 답변드려요.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          {/* 문의 유형 */}
          <div>
            <p className="mb-2 block text-sm font-bold text-[#1C1A1E]">
              문의 유형 <span className="text-[#D66A94]">*</span>
            </p>

            <div className="grid grid-cols-2 gap-2">
              {CATEGORY_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    setCategory(option.value)
                    setErrorMessage('')
                  }}
                  aria-pressed={category === option.value}
                  className={`rounded-2xl border px-4 py-3.5 text-sm font-bold transition ${
                    category === option.value
                      ? 'border-[#D66A94] bg-[#D66A94] text-white'
                      : 'border-gray-200 bg-white text-gray-500 hover:border-[#E9C6D5] hover:text-[#D66A94]'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* 답변받을 연락처 */}
          <div>
            <label
              htmlFor="inquiryContact"
              className="mb-2 block text-sm font-bold text-[#1C1A1E]"
            >
              답변받을 연락처 <span className="text-[#D66A94]">*</span>
            </label>

            <input
              id="inquiryContact"
              value={contact}
              onChange={(e) => {
                setContact(e.target.value)
                setErrorMessage('')
              }}
              placeholder="예: 이메일 주소, 카카오톡 오픈채팅 링크 등"
              maxLength={CONTACT_MAX_LENGTH}
              required
              className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-4 text-sm text-[#1C1A1E] outline-none placeholder:text-gray-400 focus:border-[#D66A94]"
            />

            <p className="mt-2 text-xs text-gray-400">
              답변을 받을 수 있는 곳을 적어 주세요. {CONTACT_MAX_LENGTH}자 이하.
            </p>
          </div>

          {/* 기억나는 닉네임 / 아이디 */}
          <div>
            <label
              htmlFor="inquiryNickname"
              className="mb-2 block text-sm font-bold text-[#1C1A1E]"
            >
              기억나는 닉네임 / 아이디{' '}
              <span className="font-medium text-gray-400">(선택)</span>
            </label>

            <input
              id="inquiryNickname"
              value={nickname}
              onChange={(e) => {
                setNickname(e.target.value)
                setErrorMessage('')
              }}
              placeholder="예: 사용하던 닉네임 또는 아이디"
              maxLength={NICKNAME_MAX_LENGTH}
              className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-4 text-sm text-[#1C1A1E] outline-none placeholder:text-gray-400 focus:border-[#D66A94]"
            />

            <p className="mt-2 text-xs text-gray-400">
              계정을 찾는 문의라면 기억나는 닉네임이나 아이디를 적어 주세요.{' '}
              {NICKNAME_MAX_LENGTH}자 이하.
            </p>
          </div>

          {/* 문의 내용 */}
          <div>
            <label
              htmlFor="inquiryContent"
              className="mb-2 block text-sm font-bold text-[#1C1A1E]"
            >
              문의 내용 <span className="text-[#D66A94]">*</span>
            </label>

            <textarea
              id="inquiryContent"
              value={content}
              onChange={(e) => {
                setContent(e.target.value)
                setErrorMessage('')
              }}
              rows={6}
              maxLength={CONTENT_MAX_LENGTH}
              required
              placeholder="문의하실 내용을 자세히 적어 주세요. (예: 가입 대략 시점, 작성한 글 제목 등)"
              className="w-full resize-none rounded-2xl border border-gray-200 bg-white px-4 py-4 text-sm leading-6 text-[#1C1A1E] outline-none placeholder:text-gray-400 focus:border-[#D66A94]"
            />

            <p className="mt-2 text-right text-xs text-gray-400">
              {content.length} / {CONTENT_MAX_LENGTH}자
            </p>
          </div>

          {errorMessage && (
            <p className="rounded-2xl bg-red-50 px-4 py-3 text-xs font-semibold text-red-500">
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-full bg-[#D66A94] py-4 text-sm font-bold text-white transition hover:bg-[#C25C86] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? '접수 중...' : '문의 남기기'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs leading-5 text-gray-400">
          기존 이메일 회원은 로그인 화면의 아이디 칸에 가입한 이메일을 그대로
          입력해 로그인할 수 있어요.
        </p>

        <p className="mt-4 text-center text-sm text-gray-400">
          <Link to="/login" className="font-bold text-[#D66A94] hover:text-[#B8507A]">
            로그인으로 돌아가기
          </Link>
        </p>
      </div>
    </main>
  )
}

export default InquiryPage
