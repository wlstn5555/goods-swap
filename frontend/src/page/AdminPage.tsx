
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  checkIsAdminApi,
  fetchAdminReportsApi,
  restorePostAdminApi,
  forceDeletePostAdminApi,
  unlockUserAdminApi,
  fetchAdminUsers,
  type AdminReportedPost,
  type AdminUser,
} from '../utils/adminApi'
import {
  fetchAdminInquiries,
  resolveAdminInquiry,
  type AdminInquiry,
} from '../utils/inquiryApi'
import { formatKstDateTime } from '../utils/dateFormat'

type StatusFilter = 'all' | 'hidden' | 'deleted' | 'active'

type AdminFeedback = {
  type: 'alert' | 'status'
  message: string
}

type AdminConfirmAction = {
  type: 'restore' | 'delete' | 'unlock' | 'resolve'
  id: number
}

const statusLabel: Record<string, string> = {
  active: '활성',
  hidden: '숨김',
  deleted: '삭제',
}

const statusBadgeClass: Record<string, string> = {
  active: 'bg-green-50 text-green-600',
  hidden: 'bg-amber-50 text-amber-600',
  deleted: 'bg-red-50 text-red-500',
}

const accountStatusLabel: Record<string, string> = {
  active: '정상',
  suspended: '7일 정지',
  banned: '영구 정지',
}

const accountStatusBadgeClass: Record<string, string> = {
  active: 'bg-green-50 text-green-600',
  suspended: 'bg-amber-50 text-amber-600',
  banned: 'bg-red-50 text-red-500',
}

const filterTabs: { key: StatusFilter; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: 'hidden', label: '숨김' },
  { key: 'deleted', label: '삭제' },
  { key: 'active', label: '활성' },
]

type AdminSection = 'reports' | 'inquiries' | 'users'
type InquiryStatusFilter = 'all' | 'open' | 'done'

const sectionTabs: { key: AdminSection; label: string }[] = [
  { key: 'reports', label: '🚨 신고 · 제재' },
  { key: 'inquiries', label: '💌 1:1 문의' },
  { key: 'users', label: '👥 회원 현황' },
]

const userStatusLabel: Record<string, string> = {
  active: '정상',
  suspended: '기간 정지',
  banned: '영구 정지',
}

const inquiryCategoryLabel: Record<string, string> = {
  ACCOUNT_FIND: '아이디 찾기',
  PASSWORD_RESET: '비밀번호 분실',
  REPORT: '신고/제재',
  OTHER: '기타',
}

const inquiryStatusLabel: Record<string, string> = {
  OPEN: '접수',
  DONE: '처리 완료',
}

const inquiryStatusBadgeClass: Record<string, string> = {
  OPEN: 'bg-amber-50 text-amber-600',
  DONE: 'bg-green-50 text-green-600',
}

const inquiryFilterTabs: { key: InquiryStatusFilter; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: 'open', label: '접수' },
  { key: 'done', label: '처리 완료' },
]

function formatDateTime(value: string | null): string {
  return formatKstDateTime(value, '-')
}

function AdminPage() {
  const [isChecking, setIsChecking] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [checkError, setCheckError] = useState('')

  const [posts, setPosts] = useState<AdminReportedPost[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [loadError, setLoadError] = useState('')

  const [filter, setFilter] = useState<StatusFilter>('all')
  const [deletingPostId, setDeletingPostId] = useState<number | null>(null)
  const [deleteReason, setDeleteReason] = useState('')
  const [deleteReasonError, setDeleteReasonError] = useState('')
  const [busyKey, setBusyKey] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<AdminFeedback | null>(null)
  const [confirmAction, setConfirmAction] =
    useState<AdminConfirmAction | null>(null)

  const [section, setSection] = useState<AdminSection>('reports')
  const [inquiries, setInquiries] = useState<AdminInquiry[]>([])
  const [isInquiryLoading, setIsInquiryLoading] = useState(false)
  const [inquiryLoadError, setInquiryLoadError] = useState('')
  const [inquiryFilter, setInquiryFilter] =
    useState<InquiryStatusFilter>('all')
  const [inquiryBusyId, setInquiryBusyId] = useState<number | null>(null)

  const [users, setUsers] = useState<AdminUser[]>([])
  const [isUserLoading, setIsUserLoading] = useState(false)
  const [userLoadError, setUserLoadError] = useState('')
  const [userSearch, setUserSearch] = useState('')

  const loadReports = useCallback(async () => {
    setIsLoading(true)
    setLoadError('')

    try {
      const data = await fetchAdminReportsApi()
      setPosts(data)
    } catch (error) {
      console.error('관리자 신고 목록 조회 실패:', error)
      setLoadError(
        error instanceof Error
          ? error.message
          : '신고 목록을 불러오지 못했어요.',
      )
    } finally {
      setIsLoading(false)
    }
  }, [])

  const loadInquiries = useCallback(async () => {
    setIsInquiryLoading(true)
    setInquiryLoadError('')

    try {
      const data = await fetchAdminInquiries()
      setInquiries(data)
    } catch (error) {
      console.error('관리자 1:1 문의 목록 조회 실패:', error)
      setInquiryLoadError(
        error instanceof Error
          ? error.message
          : '1:1 문의 목록을 불러오지 못했어요.',
      )
    } finally {
      setIsInquiryLoading(false)
    }
  }, [])

  const loadUsers = useCallback(async () => {
    setIsUserLoading(true)
    setUserLoadError('')

    try {
      const data = await fetchAdminUsers()
      setUsers(data)
    } catch (error) {
      console.error('관리자 회원 현황 조회 실패:', error)
      setUserLoadError(
        error instanceof Error
          ? error.message
          : '회원 목록을 불러오지 못했어요.',
      )
    } finally {
      setIsUserLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    const checkPermission = async () => {
      try {
        const admin = await checkIsAdminApi()

        if (cancelled) return

        setIsAdmin(admin)

        if (admin) {
          await Promise.all([loadReports(), loadInquiries(), loadUsers()])
        }
      } catch (error) {
        if (cancelled) return

        setIsAdmin(false)
        setCheckError(
          error instanceof Error
            ? error.message
            : '관리자 권한을 확인하지 못했어요.',
        )
      } finally {
        if (!cancelled) {
          setIsChecking(false)
        }
      }
    }

    checkPermission()

    return () => {
      cancelled = true
    }
  }, [loadReports, loadInquiries, loadUsers])

  const summary = useMemo(() => {
    const hidden = posts.filter((post) => post.status === 'hidden').length
    const deleted = posts.filter((post) => post.status === 'deleted').length

    const restrictedUserIds = new Set<number>()

    posts.forEach((post) => {
      if (
        post.author &&
        (post.author.accountStatus === 'suspended' ||
          post.author.accountStatus === 'banned')
      ) {
        restrictedUserIds.add(post.author.id)
      }
    })

    return {
      total: posts.length,
      hidden,
      deleted,
      restricted: restrictedUserIds.size,
    }
  }, [posts])

  const filteredPosts = useMemo(() => {
    if (filter === 'all') return posts

    return posts.filter((post) => post.status === filter)
  }, [posts, filter])

  const inquirySummary = useMemo(() => {
    const open = inquiries.filter(
      (inquiry) => inquiry.status !== 'DONE',
    ).length

    return {
      total: inquiries.length,
      open,
      done: inquiries.length - open,
    }
  }, [inquiries])

  const filteredInquiries = useMemo(() => {
    if (inquiryFilter === 'all') return inquiries

    if (inquiryFilter === 'open') {
      return inquiries.filter((inquiry) => inquiry.status !== 'DONE')
    }

    return inquiries.filter((inquiry) => inquiry.status === 'DONE')
  }, [inquiries, inquiryFilter])

  const userSummary = useMemo(() => {
    const adminCount = users.filter(
      (user) => user.role === 'ADMIN',
    ).length
    const restricted = users.filter(
      (user) =>
        user.accountStatus === 'suspended' ||
        user.accountStatus === 'banned',
    ).length

    return {
      total: users.length,
      adminCount,
      restricted,
    }
  }, [users])

  const filteredUsers = useMemo(() => {
    const keyword = userSearch.trim().toLowerCase()

    if (!keyword) return users

    return users.filter((user) => {
      const nickname = (user.nickname ?? '').toLowerCase()
      const username = (user.username ?? '').toLowerCase()
      const email = (user.email ?? '').toLowerCase()

      return (
        nickname.includes(keyword) ||
        username.includes(keyword) ||
        email.includes(keyword)
      )
    })
  }, [users, userSearch])

  const handleRestore = async (post: AdminReportedPost) => {
    if (busyKey !== null) return

    setConfirmAction(null)
    setFeedback(null)
    setBusyKey(`restore-${post.postId}`)

    try {
      await restorePostAdminApi(post.postId)
      setFeedback({ type: 'status', message: '게시글이 복구되었습니다.' })
      await loadReports()
    } catch (error) {
      setFeedback({
        type: 'alert',
        message:
          error instanceof Error
            ? error.message
            : '게시글 복구에 실패했어요.',
      })
    } finally {
      setBusyKey(null)
    }
  }

  const handleRequestForceDelete = (post: AdminReportedPost) => {
    const reason = deleteReason.trim()

    if (!reason) {
      setDeleteReasonError('삭제 사유를 입력해 주세요.')
      return
    }

    setDeleteReasonError('')
    setFeedback(null)
    setConfirmAction({ type: 'delete', id: post.postId })
  }

  const handleForceDelete = async (post: AdminReportedPost) => {
    if (busyKey !== null) return

    const reason = deleteReason.trim()

    if (!reason) {
      setDeleteReasonError('삭제 사유를 입력해 주세요.')
      setConfirmAction(null)
      return
    }

    setConfirmAction(null)
    setFeedback(null)
    setBusyKey(`delete-${post.postId}`)

    try {
      await forceDeletePostAdminApi(post.postId, reason)
      setFeedback({
        type: 'status',
        message: '게시글이 강제 삭제되었습니다.',
      })
      setDeletingPostId(null)
      setDeleteReason('')
      setDeleteReasonError('')
      await loadReports()
    } catch (error) {
      setFeedback({
        type: 'alert',
        message:
          error instanceof Error
            ? error.message
            : '게시글 강제 삭제에 실패했어요.',
      })
    } finally {
      setBusyKey(null)
    }
  }

  const handleUnlock = async (post: AdminReportedPost) => {
    if (!post.author || busyKey !== null) return

    const userId = post.author.id
    setConfirmAction(null)
    setFeedback(null)
    setBusyKey(`unlock-${userId}`)

    try {
      await unlockUserAdminApi(userId)
      setFeedback({
        type: 'status',
        message: '계정 이용 제한이 해제되었습니다.',
      })
      await loadReports()
    } catch (error) {
      setFeedback({
        type: 'alert',
        message:
          error instanceof Error
            ? error.message
            : '계정 제한 해제에 실패했어요.',
      })
    } finally {
      setBusyKey(null)
    }
  }

  const handleResolveInquiry = async (inquiry: AdminInquiry) => {
    if (inquiryBusyId !== null) return

    setConfirmAction(null)
    setFeedback(null)
    setInquiryBusyId(inquiry.id)

    try {
      await resolveAdminInquiry(inquiry.id)
      setFeedback({
        type: 'status',
        message: '문의가 처리 완료되었습니다.',
      })
      await loadInquiries()
    } catch (error) {
      setFeedback({
        type: 'alert',
        message:
          error instanceof Error ? error.message : '문의 처리에 실패했어요.',
      })
    } finally {
      setInquiryBusyId(null)
    }
  }

  if (isChecking) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center bg-white px-4">
        <p className="font-bold text-[#D66A94]">
          관리자 권한을 확인하는 중이에요... 🛡️
        </p>
      </main>
    )
  }

  if (!isAdmin) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center bg-white px-4 text-center">
        <div className="w-full max-w-md rounded-3xl border border-gray-100 bg-white px-6 py-12 shadow-sm">
          <p className="text-5xl">🔒</p>
          <h1 className="mt-5 text-xl font-black text-[#1C1A1E]">
            관리자 권한이 필요해요
          </h1>
          <p className="mt-2 text-sm leading-6 text-gray-400">
            {checkError ||
              '관리자 계정으로 로그인했을 때만 관리자 대시보드를 이용할 수 있어요.'}
          </p>
          <Link
            to="/"
            className="mt-6 inline-block rounded-full bg-[#D66A94] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#C25C86]"
          >
            홈으로 돌아가기
          </Link>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-white px-4 py-8 text-[#1C1A1E] sm:px-5 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <Link
          to="/mypage"
          className="mb-5 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-[#D66A94]"
        >
          ← 마이페이지로 돌아가기
        </Link>

        <div className="mb-8">
          <p className="text-xs font-bold tracking-[0.18em] text-[#D66A94] sm:text-sm">GOODS SWAP</p>
          <h1 className="mt-2 text-2xl font-black text-[#1C1A1E] sm:text-3xl">
            🛡️ 관리자 대시보드
          </h1>
          <p className="mt-3 text-sm text-gray-400">
            신고가 접수된 게시글과 계정 제재 내역, 1:1 문의, 가입 회원 현황을 확인하고 복구·삭제·제한 해제·처리 완료를 진행해 보세요.
          </p>
        </div>

        {feedback && (
          <p
            role={feedback.type}
            className={`mb-6 rounded-2xl border px-4 py-3 text-xs font-semibold leading-5 ${
              feedback.type === 'alert'
                ? 'border-red-100 bg-red-50 text-red-500'
                : 'border-[#F3DCE6] bg-[#FDF4F8] text-[#D66A94]'
            }`}
          >
            {feedback.message}
          </p>
        )}

        <div className="mb-6 flex gap-2 overflow-x-auto rounded-full border border-gray-100 bg-white p-1.5 sm:w-fit">
          {sectionTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setSection(tab.key)
                setFeedback(null)
                setConfirmAction(null)
              }}
              className={`flex-1 whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-bold transition sm:flex-none sm:px-7 ${
                section === tab.key
                  ? 'bg-[#D66A94] text-white'
                  : 'text-gray-400 hover:text-[#D66A94]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {section === 'reports' ? (
          <>
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <div className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm">
            <p className="text-xs font-bold text-gray-400">
              신고 접수 게시글
            </p>
            <p className="mt-2 text-2xl font-black text-[#D66A94]">
              {summary.total}건
            </p>
          </div>

          <div className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm">
            <p className="text-xs font-bold text-gray-400">임시 숨김</p>
            <p className="mt-2 text-2xl font-black text-amber-500">
              {summary.hidden}건
            </p>
          </div>

          <div className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm">
            <p className="text-xs font-bold text-gray-400">강제 삭제</p>
            <p className="mt-2 text-2xl font-black text-red-500">
              {summary.deleted}건
            </p>
          </div>

          <div className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm">
            <p className="text-xs font-bold text-gray-400">제재 회원</p>
            <p className="mt-2 text-2xl font-black text-[#1C1A1E]">
              {summary.restricted}명
            </p>
          </div>
        </section>

        <div className="mt-6 flex gap-2 overflow-x-auto rounded-full border border-gray-100 bg-white p-1.5 sm:w-fit">
          {filterTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`flex-1 whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-bold transition sm:flex-none sm:px-7 ${
                filter === tab.key
                  ? 'bg-[#D66A94] text-white'
                  : 'text-gray-400 hover:text-[#D66A94]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="mt-8 rounded-3xl border border-gray-100 bg-white px-6 py-16 text-center">
            <p className="font-bold text-[#D66A94]">
              신고 목록을 불러오는 중이에요... 🌸
            </p>
          </div>
        ) : loadError ? (
          <div className="mt-8 rounded-3xl border border-gray-100 bg-white px-6 py-16 text-center">
            <p className="text-4xl">⚠️</p>
            <p className="mt-4 font-bold text-[#1C1A1E]">{loadError}</p>
            <button
              type="button"
              onClick={loadReports}
              className="mt-5 rounded-full bg-[#D66A94] px-6 py-3 text-sm font-bold text-white hover:bg-[#C25C86]"
            >
              다시 불러오기
            </button>
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-gray-100 bg-white px-6 py-16 text-center">
            <p className="text-5xl">🎉</p>
            <p className="mt-4 font-bold text-[#1C1A1E]">
              해당 상태의 게시글이 없어요.
            </p>
            <p className="mt-2 text-sm text-gray-400">
              운영정책에 따라 처리할 게시글이 없습니다.
            </p>
          </div>
        ) : (
          <div className="mt-6 flex flex-col gap-5">
            {filteredPosts.map((post) => {
              const currentStatus = statusLabel[post.status] ?? post.status
              const statusClass =
                statusBadgeClass[post.status] ?? 'bg-[#FDF4F8] text-[#D66A94]'
              const author = post.author
              const authorStatus = author?.accountStatus ?? ''
              const authorStatusText =
                accountStatusLabel[authorStatus] ?? authorStatus
              const authorStatusClass =
                accountStatusBadgeClass[authorStatus] ??
                'bg-[#FDF4F8] text-[#D66A94]'
              const isRestricted =
                authorStatus === 'suspended' || authorStatus === 'banned'

              return (
                <article
                  key={post.postId}
                  className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${statusClass}`}
                    >
                      {currentStatus}
                    </span>
                    <span className="rounded-full bg-[#FCE8EF] px-3 py-1 text-xs font-bold text-[#D66A94]">
                      신고 누적 {post.reportCount}건
                    </span>
                    {post.category && (
                      <span className="text-xs text-gray-400">
                        {post.category}
                      </span>
                    )}
                  </div>

                  <Link
                    to={`/product/${post.postId}`}
                    className="mt-3 block break-keep text-lg font-black text-[#1C1A1E] transition hover:text-[#D66A94]"
                  >
                    {post.title}
                  </Link>

                  <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500">
                    <span>작성자</span>
                    {post.authorId != null ? (
                      <Link
                        to={`/shop/${post.authorId}`}
                        className="font-bold text-[#D66A94] hover:underline"
                      >
                        {author?.nickname ?? post.authorNickname}님의 교환터 →
                      </Link>
                    ) : (
                      <span className="font-bold text-gray-500">
                        {post.authorNickname}
                      </span>
                    )}
                    <span className="text-gray-300">·</span>
                    <span>작성일 {formatDateTime(post.createdAt)}</span>
                  </div>

                  {post.moderationReason && (
                    <div className="mt-4 rounded-2xl border border-gray-100 bg-[#FAF9FB] px-4 py-3">
                      <p className="text-xs font-bold text-[#D66A94]">
                        처리 사유
                      </p>
                      <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-6 text-gray-500">
                        {post.moderationReason}
                      </p>
                      {post.moderatedAt && (
                        <p className="mt-1 text-[11px] text-gray-400">
                          처리 시각: {formatDateTime(post.moderatedAt)}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="mt-4">
                    <p className="text-xs font-bold text-[#1C1A1E]">
                      신고 상세 ({post.reports.length}건)
                    </p>

                    {post.reports.length === 0 ? (
                      <p className="mt-2 text-xs text-gray-400">
                        접수된 신고 내역이 없습니다.
                      </p>
                    ) : (
                      <ul className="mt-2 space-y-2">
                        {post.reports.map((report) => (
                          <li
                            key={report.id}
                            className="rounded-2xl border border-gray-100 bg-[#FAF9FB] px-4 py-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#D66A94]">
                                {report.reason}
                              </span>
                              <span className="text-[11px] text-gray-400">
                                {formatDateTime(report.createdAt)}
                              </span>
                            </div>

                            {report.detail && (
                              <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-5 text-gray-500">
                                {report.detail}
                              </p>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-gray-100 bg-[#FAF9FB] px-4 py-3">
                    <span className="text-xs font-bold text-gray-500">
                      작성자 계정 상태
                    </span>

                    {author ? (
                      <>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${authorStatusClass}`}
                        >
                          {authorStatusText}
                        </span>
                        <span className="text-xs text-gray-400">
                          위반 {author.violationCount}회
                        </span>
                        {author.suspendedUntil && (
                          <span className="text-xs text-gray-400">
                            정지 해제 예정: {formatDateTime(author.suspendedUntil)}
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-xs text-gray-400">
                        회원 정보를 찾을 수 없습니다.
                      </span>
                    )}
                  </div>

                  <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                    {post.status !== 'active' && (
                      <button
                        type="button"
                        onClick={() => {
                          setFeedback(null)
                          setConfirmAction({
                            type: 'restore',
                            id: post.postId,
                          })
                        }}
                        disabled={
                          busyKey !== null ||
                          (confirmAction?.type === 'restore' &&
                            confirmAction.id === post.postId)
                        }
                        className="rounded-full bg-[#D66A94] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#C25C86] disabled:opacity-50"
                      >
                        {busyKey === `restore-${post.postId}`
                          ? '복구 중...'
                          : '게시글 복구'}
                      </button>
                    )}

                    {post.status !== 'deleted' && (
                      <button
                        type="button"
                        onClick={() => {
                          setDeletingPostId(
                            deletingPostId === post.postId
                              ? null
                              : post.postId,
                          )
                          setDeleteReason('')
                          setDeleteReasonError('')

                          if (confirmAction?.type === 'delete') {
                            setConfirmAction(null)
                          }
                        }}
                        disabled={busyKey !== null}
                        className="rounded-xl border border-red-200 bg-white px-5 py-2.5 text-sm font-bold text-red-500 transition hover:bg-red-50 disabled:opacity-50"
                      >
                        강제 삭제
                      </button>
                    )}

                    {author && isRestricted && (
                      <button
                        type="button"
                        onClick={() => {
                          setFeedback(null)
                          setConfirmAction({
                            type: 'unlock',
                            id: author.id,
                          })
                        }}
                        disabled={
                          busyKey !== null ||
                          (confirmAction?.type === 'unlock' &&
                            confirmAction.id === author.id)
                        }
                        className="rounded-full border border-[#E9C6D5] bg-white px-5 py-2.5 text-sm font-bold text-[#D66A94] transition hover:bg-[#FDF4F8] disabled:opacity-50"
                      >
                        {busyKey === `unlock-${author.id}`
                          ? '해제 중...'
                          : '계정 제한 해제'}
                      </button>
                    )}
                  </div>

                  {confirmAction?.type === 'restore' &&
                    confirmAction.id === post.postId && (
                      <div className="mt-4 rounded-2xl border border-[#F3DCE6] bg-[#FDF4F8] p-4">
                        <p className="break-keep text-sm font-bold text-[#1C1A1E]">
                          "{post.title}" 게시글을 복구할까요?
                        </p>
                        <p className="mt-1 break-keep text-xs leading-5 text-gray-500">
                          게시글이 다시 활성화되고 작성자에게 알림이 발송됩니다.
                        </p>

                        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                          <button
                            type="button"
                            onClick={() => setConfirmAction(null)}
                            disabled={busyKey !== null}
                            className="rounded-full border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-[#FAF9FB] disabled:opacity-50"
                          >
                            취소
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRestore(post)}
                            disabled={busyKey !== null}
                            className="rounded-full bg-[#D66A94] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#C25C86] disabled:opacity-50"
                          >
                            {busyKey === `restore-${post.postId}`
                              ? '복구 중...'
                              : '네, 복구할게요'}
                          </button>
                        </div>
                      </div>
                    )}

                  {confirmAction?.type === 'unlock' &&
                    author &&
                    confirmAction.id === author.id && (
                      <div className="mt-4 rounded-2xl border border-[#F3DCE6] bg-[#FDF4F8] p-4">
                        <p className="break-keep text-sm font-bold text-[#1C1A1E]">
                          {author.nickname}님의 계정 이용 제한을 해제할까요?
                        </p>
                        <p className="mt-1 break-keep text-xs leading-5 text-gray-500">
                          계정이 정상 상태로 돌아가고 본인에게 알림이 발송됩니다.
                        </p>

                        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                          <button
                            type="button"
                            onClick={() => setConfirmAction(null)}
                            disabled={busyKey !== null}
                            className="rounded-full border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-[#FAF9FB] disabled:opacity-50"
                          >
                            취소
                          </button>

                          <button
                            type="button"
                            onClick={() => handleUnlock(post)}
                            disabled={busyKey !== null}
                            className="rounded-full bg-[#D66A94] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#C25C86] disabled:opacity-50"
                          >
                            {busyKey === `unlock-${author.id}`
                              ? '해제 중...'
                              : '네, 해제할게요'}
                          </button>
                        </div>
                      </div>
                    )}

                  {deletingPostId === post.postId && (
                    <div className="mt-4 rounded-2xl border border-red-100 bg-red-50/60 p-4">
                      {confirmAction?.type === 'delete' &&
                      confirmAction.id === post.postId ? (
                        <>
                          <p className="break-keep text-sm font-bold text-red-600">
                            "{post.title}" 게시글을 강제 삭제할까요?
                          </p>
                          <p className="mt-1 break-keep text-xs leading-5 text-gray-600">
                            작성자 위반 횟수와 계정 제재가 함께 반영되며, 삭제한
                            게시글은 복구할 수 없어요.
                          </p>

                          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                            <button
                              type="button"
                              onClick={() => setConfirmAction(null)}
                              disabled={busyKey !== null}
                              className="rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-bold text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                            >
                              취소
                            </button>

                            <button
                              type="button"
                              onClick={() => handleForceDelete(post)}
                              disabled={busyKey !== null}
                              className="rounded-xl bg-red-500 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-red-600 disabled:opacity-50"
                            >
                              {busyKey === `delete-${post.postId}`
                                ? '삭제 중...'
                                : '네, 강제 삭제할게요'}
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <label
                            htmlFor={`delete-reason-${post.postId}`}
                            className="block text-xs font-bold text-red-500"
                          >
                            강제 삭제 사유
                          </label>

                          <textarea
                            id={`delete-reason-${post.postId}`}
                            value={deleteReason}
                            onChange={(e) => {
                              setDeleteReason(e.target.value)

                              if (deleteReasonError) {
                                setDeleteReasonError('')
                              }
                            }}
                            rows={2}
                            maxLength={200}
                            placeholder="예: 허위 매물 확인으로 운영정책에 따라 삭제합니다."
                            className="mt-2 w-full rounded-xl border border-red-100 bg-white px-4 py-3 text-sm outline-none focus:border-red-300"
                          />

                          {deleteReasonError && (
                            <p
                              role="alert"
                              className="mt-2 rounded-xl border border-red-100 bg-white px-4 py-2.5 text-xs font-semibold leading-5 text-red-500"
                            >
                              {deleteReasonError}
                            </p>
                          )}

                          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                            <button
                              type="button"
                              onClick={() => handleRequestForceDelete(post)}
                              disabled={busyKey !== null}
                              className="rounded-xl bg-red-500 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-red-600 disabled:opacity-50"
                            >
                              강제 삭제 확인
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setDeletingPostId(null)
                                setDeleteReason('')
                                setDeleteReasonError('')

                                if (confirmAction?.type === 'delete') {
                                  setConfirmAction(null)
                                }
                              }}
                              className="rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-bold text-gray-500 hover:bg-gray-50"
                            >
                              취소
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}
          </>
        ) : section === 'inquiries' ? (
          <>
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
              <div className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm">
                <p className="text-xs font-bold text-gray-400">전체 문의</p>
                <p className="mt-2 text-2xl font-black text-[#D66A94]">
                  {inquirySummary.total}건
                </p>
              </div>

              <div className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm">
                <p className="text-xs font-bold text-gray-400">접수 대기</p>
                <p className="mt-2 text-2xl font-black text-amber-500">
                  {inquirySummary.open}건
                </p>
              </div>

              <div className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm">
                <p className="text-xs font-bold text-gray-400">처리 완료</p>
                <p className="mt-2 text-2xl font-black text-green-600">
                  {inquirySummary.done}건
                </p>
              </div>
            </section>

            <div className="mt-6 flex gap-2 overflow-x-auto rounded-full border border-gray-100 bg-white p-1.5 sm:w-fit">
              {inquiryFilterTabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setInquiryFilter(tab.key)}
                  className={`flex-1 whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-bold transition sm:flex-none sm:px-7 ${
                    inquiryFilter === tab.key
                      ? 'bg-[#D66A94] text-white'
                      : 'text-gray-400 hover:text-[#D66A94]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {isInquiryLoading ? (
              <div className="mt-8 rounded-3xl border border-gray-100 bg-white px-6 py-16 text-center">
                <p className="font-bold text-[#D66A94]">
                  1:1 문의 목록을 불러오는 중이에요... 💌
                </p>
              </div>
            ) : inquiryLoadError ? (
              <div className="mt-8 rounded-3xl border border-gray-100 bg-white px-6 py-16 text-center">
                <p className="text-4xl">⚠️</p>
                <p className="mt-4 font-bold text-[#1C1A1E]">
                  {inquiryLoadError}
                </p>
                <button
                  type="button"
                  onClick={loadInquiries}
                  className="mt-5 rounded-full bg-[#D66A94] px-6 py-3 text-sm font-bold text-white hover:bg-[#C25C86]"
                >
                  다시 불러오기
                </button>
              </div>
            ) : filteredInquiries.length === 0 ? (
              <div className="mt-8 rounded-3xl border border-gray-100 bg-white px-6 py-16 text-center">
                <p className="text-5xl">💌</p>
                <p className="mt-4 font-bold text-[#1C1A1E]">
                  해당 상태의 1:1 문의가 없어요.
                </p>
                <p className="mt-2 text-sm text-gray-400">
                  사용자가 남긴 1:1 문의가 이곳에 최신순으로 표시됩니다.
                </p>
              </div>
            ) : (
              <div className="mt-6 flex flex-col gap-5">
                {filteredInquiries.map((inquiry) => {
                  const isDone = inquiry.status === 'DONE'
                  const categoryText =
                    inquiryCategoryLabel[inquiry.category] ?? inquiry.category
                  const statusText = inquiryStatusLabel[
                    isDone ? 'DONE' : 'OPEN'
                  ]
                  const statusClass =
                    inquiryStatusBadgeClass[isDone ? 'DONE' : 'OPEN']

                  return (
                    <article
                      key={inquiry.id}
                      className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${statusClass}`}
                        >
                          {statusText}
                        </span>
                        <span className="rounded-full bg-[#FCE8EF] px-3 py-1 text-xs font-bold text-[#D66A94]">
                          {categoryText}
                        </span>
                        <span className="text-xs text-gray-400">
                          #{inquiry.id}
                        </span>
                        {inquiry.userId != null && (
                          <span className="text-xs text-gray-400">
                            회원 ID {inquiry.userId}
                          </span>
                        )}
                      </div>

                      <dl className="mt-4 space-y-2 text-sm">
                        <div className="flex flex-wrap gap-x-2">
                          <dt className="shrink-0 text-xs font-bold text-gray-500">
                            연락처
                          </dt>
                          <dd className="break-all font-semibold text-[#1C1A1E]">
                            {inquiry.contact}
                          </dd>
                        </div>
                        <div className="flex flex-wrap gap-x-2">
                          <dt className="shrink-0 text-xs font-bold text-gray-500">
                            기억나는 닉네임 / 아이디
                          </dt>
                          <dd className="break-all text-[#1C1A1E]">
                            {inquiry.nickname ? (
                              inquiry.nickname
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-4 rounded-2xl border border-gray-100 bg-[#FAF9FB] px-4 py-3">
                        <p className="text-xs font-bold text-[#D66A94]">
                          문의 내용
                        </p>
                        <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-6 text-gray-600">
                          {inquiry.content}
                        </p>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-gray-400">
                        <span>접수 시각: {formatDateTime(inquiry.createdAt)}</span>
                        {inquiry.resolvedAt && (
                          <>
                            <span className="text-gray-300">·</span>
                            <span>
                              처리 시각: {formatDateTime(inquiry.resolvedAt)}
                            </span>
                          </>
                        )}
                      </div>

                      {!isDone && (
                        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                          <button
                            type="button"
                            onClick={() => {
                              setFeedback(null)
                              setConfirmAction({
                                type: 'resolve',
                                id: inquiry.id,
                              })
                            }}
                            disabled={
                              inquiryBusyId !== null ||
                              (confirmAction?.type === 'resolve' &&
                                confirmAction.id === inquiry.id)
                            }
                            className="rounded-full bg-[#D66A94] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#C25C86] disabled:opacity-50"
                          >
                            {inquiryBusyId === inquiry.id
                              ? '처리 중...'
                              : '처리 완료'}
                          </button>

                          {confirmAction?.type === 'resolve' &&
                            confirmAction.id === inquiry.id && (
                              <div className="w-full rounded-2xl border border-[#F3DCE6] bg-[#FDF4F8] p-4">
                                <p className="break-keep text-sm font-bold text-[#1C1A1E]">
                                  #{inquiry.id} 1:1 문의를 처리 완료로 바꿀까요?
                                </p>
                                <p className="mt-1 break-keep text-xs leading-5 text-gray-500">
                                  상태가 '처리 완료'로 바뀝니다.
                                </p>

                                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                                  <button
                                    type="button"
                                    onClick={() => setConfirmAction(null)}
                                    disabled={inquiryBusyId !== null}
                                    className="rounded-full border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-[#FAF9FB] disabled:opacity-50"
                                  >
                                    취소
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleResolveInquiry(inquiry)}
                                    disabled={inquiryBusyId !== null}
                                    className="rounded-full bg-[#D66A94] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#C25C86] disabled:opacity-50"
                                  >
                                    {inquiryBusyId === inquiry.id
                                      ? '처리 중...'
                                      : '네, 처리할게요'}
                                  </button>
                                </div>
                              </div>
                            )}
                        </div>
                      )}
                    </article>
                  )
                })}
              </div>
            )}
          </>
        ) : (
          <>
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
              <div className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm">
                <p className="text-xs font-bold text-gray-400">전체 회원</p>
                <p className="mt-2 text-2xl font-black text-[#D66A94]">
                  {userSummary.total}명
                </p>
              </div>

              <div className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm">
                <p className="text-xs font-bold text-gray-400">관리자</p>
                <p className="mt-2 text-2xl font-black text-[#1C1A1E]">
                  {userSummary.adminCount}명
                </p>
              </div>

              <div className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm">
                <p className="text-xs font-bold text-gray-400">
                  정지 · 영구 정지
                </p>
                <p className="mt-2 text-2xl font-black text-red-500">
                  {userSummary.restricted}명
                </p>
              </div>
            </section>

            <div className="mt-6 rounded-3xl border border-gray-100 bg-white p-3 shadow-sm">
              <label htmlFor="admin-user-search" className="sr-only">
                회원 검색
              </label>
              <input
                id="admin-user-search"
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="닉네임 · 아이디로 검색"
                className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#1C1A1E] outline-none placeholder:text-gray-400 focus:border-[#D66A94]"
              />
            </div>

            {isUserLoading ? (
              <div className="mt-8 rounded-3xl border border-gray-100 bg-white px-6 py-16 text-center">
                <p className="font-bold text-[#D66A94]">
                  회원 목록을 불러오는 중이에요... 👥
                </p>
              </div>
            ) : userLoadError ? (
              <div className="mt-8 rounded-3xl border border-gray-100 bg-white px-6 py-16 text-center">
                <p className="text-4xl">⚠️</p>
                <p className="mt-4 font-bold text-[#1C1A1E]">{userLoadError}</p>
                <button
                  type="button"
                  onClick={loadUsers}
                  className="mt-5 rounded-full bg-[#D66A94] px-6 py-3 text-sm font-bold text-white hover:bg-[#C25C86]"
                >
                  다시 불러오기
                </button>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="mt-8 rounded-3xl border border-gray-100 bg-white px-6 py-16 text-center">
                <p className="text-5xl">👥</p>
                <p className="mt-4 font-bold text-[#1C1A1E]">
                  {users.length === 0
                    ? '아직 가입한 회원이 없어요.'
                    : '검색 결과에 맞는 회원이 없어요.'}
                </p>
                <p className="mt-2 text-sm text-gray-400">
                  가입한 회원이 최신 가입순으로 이곳에 표시됩니다.
                </p>
              </div>
            ) : (
              <div className="mt-6 flex flex-col gap-4">
                {filteredUsers.map((user) => {
                  const status = user.accountStatus || 'active'
                  const statusText = userStatusLabel[status] ?? status
                  const statusClass =
                    accountStatusBadgeClass[status] ??
                    'bg-[#FDF4F8] text-[#D66A94]'
                  const isAdminRole = user.role === 'ADMIN'
                  const displayId = user.username || user.email || '-'

                  return (
                    <article
                      key={user.id}
                      className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-black text-[#1C1A1E]">
                          {user.nickname}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            isAdminRole
                              ? 'bg-[#D66A94] text-white'
                              : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          {user.role}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${statusClass}`}
                        >
                          {statusText}
                        </span>
                        <span className="ml-auto text-[11px] text-gray-400">
                          #{user.id}
                        </span>
                      </div>

                      <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 text-xs sm:grid-cols-2">
                        <div className="flex min-w-0 flex-wrap gap-x-2">
                          <dt className="shrink-0 font-bold text-gray-500">
                            아이디
                          </dt>
                          <dd className="min-w-0 break-all font-semibold text-[#1C1A1E]">
                            {displayId}
                          </dd>
                        </div>

                        <div className="flex min-w-0 flex-wrap gap-x-2">
                          <dt className="shrink-0 font-bold text-gray-500">
                            가입일
                          </dt>
                          <dd className="text-gray-500">
                            {formatDateTime(user.createdAt)}
                          </dd>
                        </div>

                        <div className="flex min-w-0 flex-wrap gap-x-2">
                          <dt className="shrink-0 font-bold text-gray-500">
                            위반 횟수
                          </dt>
                          <dd className="text-gray-500">
                            {user.violationCount}회
                          </dd>
                        </div>

                        {status === 'suspended' && user.suspendedUntil && (
                          <div className="flex min-w-0 flex-wrap gap-x-2">
                            <dt className="shrink-0 font-bold text-gray-500">
                              정지 해제 예정
                            </dt>
                            <dd className="text-gray-500">
                              {formatDateTime(user.suspendedUntil)}
                            </dd>
                          </div>
                        )}
                      </dl>
                    </article>
                  )
                })}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  )
}

export default AdminPage
