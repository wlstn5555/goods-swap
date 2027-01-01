import { requestPushPermission } from '../utils/pushNotification'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  getCurrentUser,
  getDisplayAccountId,
  logout,
  deleteAccount,
  updateProfile,
  type CurrentUser,
} from '../utils/authStorage'
import { isTradeCompleted, type TradePost } from '../utils/tradePostStorage'
import { fetchTradePosts } from '../utils/tradePostApi'
import {
  getApplicationsByUser,
  type TradeApplication,
} from '../utils/applicationStorage'
import { fetchMyApplications } from '../utils/applicationApi'
import {
  fetchMyJjimsApi,
  toggleJjimApi,
} from '../utils/jjimApi'
import {
  sanitizeOpenChatUrl,
  validateOpenChatUrl,
} from '../utils/openChatUrl'
import { compressImageToDataUrl } from '../utils/imageCompress'
import { formatKstDate } from '../utils/dateFormat'

function MyPage() {
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(
    getCurrentUser,
  )

  const [myPosts, setMyPosts] = useState<TradePost[]>([])
  const [myApplications, setMyApplications] = useState<TradeApplication[]>(
    () => {
      const user = getCurrentUser()
      return user ? getApplicationsByUser(user.id) : []
    },
  )
  const [myJjimPosts, setMyJjimPosts] = useState<TradePost[]>([])

  const [isEditingProfile, setIsEditingProfile] = useState(false)
  const [editNickname, setEditNickname] = useState('')
  const [editProfileImage, setEditProfileImage] = useState<string | null>(null)
  const [editOpenChatUrl, setEditOpenChatUrl] = useState('')
  const [openChatUrlError, setOpenChatUrlError] = useState('')

  const [deletePassword, setDeletePassword] = useState('')
  const [showDeleteForm, setShowDeleteForm] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const [profileRefresh, setProfileRefresh] = useState(0)
  const [isPushLoading, setIsPushLoading] = useState(false)
  const [pushStatusMessage, setPushStatusMessage] = useState('')

  const [postsError, setPostsError] = useState('')
  const [jjimError, setJjimError] = useState('')

  const [profileError, setProfileError] = useState('')
  const [profileStatusMessage, setProfileStatusMessage] = useState('')

  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false)
  const [logoutStatusMessage, setLogoutStatusMessage] = useState('')

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [deleteStatusMessage, setDeleteStatusMessage] = useState('')

  const logoutRedirectTimerRef = useRef<number | null>(null)
  const deleteRedirectTimerRef = useRef<number | null>(null)
  const skipLoginRedirectRef = useRef(false)

  useEffect(() => {
    return () => {
      if (logoutRedirectTimerRef.current !== null) {
        window.clearTimeout(logoutRedirectTimerRef.current)
      }

      if (deleteRedirectTimerRef.current !== null) {
        window.clearTimeout(deleteRedirectTimerRef.current)
      }
    }
  }, [])

  const handleEnablePush = async () => {
    setIsPushLoading(true)
    setPushStatusMessage('')

    try {
      const token = await requestPushPermission()

      if (token) {
        setPushStatusMessage('푸시 알림이 활성화되었습니다!')
      }
    } finally {
      setIsPushLoading(false)
    }
  }
  useEffect(() => {
    if (!currentUser) {
      if (!skipLoginRedirectRef.current) {
        navigate('/login', { replace: true })
      }

      return
    }

    const loadMyPagePosts = async () => {
      setPostsError('')

      try {
        const allPosts = await fetchTradePosts()

        // DB 게시글 중 현재 로그인한 사용자가 작성한 게시글
        setMyPosts(
          allPosts.filter((post) => post.userId === currentUser.id),
        )

        // 찜한 게시글도 DB 데이터에서 가져오기
        const jjimIds: number[] = await fetchMyJjimsApi().catch((): number[] => [])
        setMyJjimPosts(
          allPosts.filter((post) => jjimIds.includes(post.id)),
        )
      } catch (error) {
        console.error('마이페이지 게시글 조회 실패:', error)
        setPostsError('게시글을 불러오지 못했어요.')
      }
    }

    loadMyPagePosts()

    fetchMyApplications()
      .then((applications) => {
        setMyApplications(
          applications.map((application) => ({
            ...application,
            postId: String(application.postId),
            date: application.date ?? application.createdAt ?? '',
          })),
        )
      })
      .catch((error) => {
        console.error('내 신청 내역 조회 실패:', error)
      })
  }, [currentUser, navigate])

  useEffect(() => {
    const refreshProfile = () => {
      const latestUser = getCurrentUser()

      if (latestUser) {
        setCurrentUser(latestUser)
      }

      setProfileRefresh((previous) => previous + 1)
    }

    window.addEventListener('goods-swap-profile-update', refreshProfile)
    window.addEventListener('storage', refreshProfile)

    return () => {
      window.removeEventListener('goods-swap-profile-update', refreshProfile)
      window.removeEventListener('storage', refreshProfile)
    }
  }, [])

  const openProfileEditor = () => {
    if (!currentUser) return

    setEditNickname(currentUser.nickname)
    setEditProfileImage(currentUser.profileImage ?? null)
    setEditOpenChatUrl(currentUser.openChatUrl ?? '')
    setOpenChatUrlError('')
    setProfileError('')
    setProfileStatusMessage('')
    setIsEditingProfile(true)
  }

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]

    if (!file) return

    setProfileError('')

    if (!file.type.startsWith('image/')) {
      setProfileError('이미지 파일만 등록할 수 있어요.')
      e.target.value = ''
      return
    }

    if (file.size > 1024 * 1024) {
      setProfileError('프로필 사진은 1MB 이하의 이미지를 선택해 주세요.')
      e.target.value = ''
      return
    }

    try {
      const dataUrl = await compressImageToDataUrl(file, {
        maxDimension: 512,
        quality: 0.8,
      })

      setEditProfileImage(dataUrl)
    } catch {
      setProfileError('이미지를 불러오지 못했어요.')
    }

    e.target.value = ''
  }

  const handleSaveProfile = async (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault()

  const openChatUrlResult = validateOpenChatUrl(editOpenChatUrl)

  if (!openChatUrlResult.ok) {
    setOpenChatUrlError(openChatUrlResult.message ?? '')
    return
  }

  setOpenChatUrlError('')
  setProfileError('')

  try {
    const updatedUser = await updateProfile(
      editNickname,
      editProfileImage,
      openChatUrlResult.normalized,
    )

    setCurrentUser(updatedUser)
    setIsEditingProfile(false)
    setProfileStatusMessage('프로필이 변경되었습니다.')
  } catch (error) {
    setProfileError(
      error instanceof Error
        ? error.message
        : '프로필 변경에 실패했어요.',
    )
  }
}

  const handleRemoveJjim = async (postId: number) => {
    setJjimError('')

    try {
      const result = await toggleJjimApi(postId)

      if (!result.jjimed) {
        setMyJjimPosts((previous) =>
          previous.filter((post) => post.id !== postId),
        )
      }
    } catch (error) {
      setJjimError(
        error instanceof Error
          ? error.message
          : '찜 취소에 실패했어요. 다시 시도해 주세요.',
      )
    }
  }

  const openLogoutConfirm = () => {
    setLogoutStatusMessage('')
    setLogoutConfirmOpen(true)
  }

  const handleConfirmLogout = () => {
    if (logoutRedirectTimerRef.current !== null) return

    skipLoginRedirectRef.current = true
    logout()
    setLogoutConfirmOpen(false)
    setCurrentUser(null)
    setLogoutStatusMessage('로그아웃되었습니다. 홈으로 이동할게요.')
    logoutRedirectTimerRef.current = window.setTimeout(() => {
      navigate('/', { replace: true })
    }, 800)
  }

  const handleDeleteAccount = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (isDeleting) return

    if (!deletePassword) {
      setDeleteError('비밀번호를 입력해 주세요.')
      setDeleteConfirmOpen(false)
      return
    }

    setDeleteError('')
    setDeleteConfirmOpen(true)
  }

  const handleCancelDeleteConfirm = () => {
    setDeleteConfirmOpen(false)
    setDeleteError('')
  }

  const handleConfirmDeleteAccount = async () => {
    if (isDeleting) return

    setDeleteError('')

    try {
      setIsDeleting(true)
      await deleteAccount(deletePassword)

      skipLoginRedirectRef.current = true
      setDeleteConfirmOpen(false)
      setShowDeleteForm(false)
      setDeletePassword('')
      setCurrentUser(null)
      setDeleteStatusMessage('회원탈퇴가 완료되었습니다. 홈으로 이동할게요.')
      deleteRedirectTimerRef.current = window.setTimeout(() => {
        navigate('/', { replace: true })
      }, 800)
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : '회원탈퇴 중 오류가 발생했습니다.',
      )
    } finally {
      setIsDeleting(false)
    }
  }

  const getAuthorNickname = (post: TradePost) => {
    return post.authorNickname ?? '굿즈 스왑 회원'
  }

  const renderAuthor = (post: TradePost) => {
    const nickname = getAuthorNickname(post)

    return (
      <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#FCE8EF] text-xs sm:h-8 sm:w-8 sm:text-sm">
          {post.authorProfileImage ? (
            <img
              src={post.authorProfileImage}
              alt={`${nickname} 프로필`}
              className="h-full w-full object-cover"
            />
          ) : (
            '🌸'
          )}
        </div>

        <span className="min-w-0 truncate text-[11px] font-semibold text-gray-500 sm:text-xs">
          {nickname}
        </span>
      </div>
    )
  }

  if (!currentUser) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center bg-white px-4">
        <p
          role="status"
          className="mx-auto max-w-md rounded-2xl border border-[#F3DCE6] bg-[#FDF4F8] px-4 py-3 text-center text-sm font-semibold leading-6 text-[#D66A94]"
        >
          {logoutStatusMessage ||
            deleteStatusMessage ||
            '로그인이 필요한 서비스입니다. 로그인 페이지로 이동할게요.'}
        </p>
      </main>
    )
  }

  // 신규 회원은 아이디를, 기존 이메일 회원은 이메일을 표시한다.
  // 내부 placeholder 이메일(@id.goodsswap)은 숨긴다.
  const displayAccountId = getDisplayAccountId(currentUser)

  void profileRefresh

  return (
    <main className="min-h-screen bg-white text-[#1C1A1E] px-4 py-8 sm:px-5 sm:py-12">
      <div className="mx-auto max-w-5xl">

        <div className="mb-8 sm:mb-10">
          <p className="text-xs font-bold tracking-[0.18em] text-[#D66A94] sm:text-sm">
            GOODS SWAP
          </p>
          <h1 className="mt-2 break-keep text-2xl font-black text-[#1C1A1E] sm:text-3xl">
            마이페이지
          </h1>
          <p className="mt-2 break-keep text-xs text-gray-500 sm:mt-3 sm:text-sm">
            나의 굿즈 교환 활동을 관리해 보세요.
          </p>
        </div>

        {postsError && (
          <p
            role="alert"
            className="mb-6 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-xs font-semibold leading-5 text-red-500"
          >
            {postsError}
          </p>
        )}

        <section className="rounded-3xl border border-gray-100 bg-white p-4 shadow-sm sm:p-9">
          <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-5">
            <div className="flex min-w-0 items-center gap-4 sm:flex-1 sm:gap-5">
              {currentUser.profileImage ? (
                <img
                  src={currentUser.profileImage}
                  alt="프로필 사진"
                  className="h-16 w-16 shrink-0 rounded-full border-2 border-gray-100 object-cover sm:h-20 sm:w-20"
                />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#FCE8EF] text-3xl sm:h-20 sm:w-20 sm:text-4xl">
                  🧸
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="text-xs text-gray-500 sm:text-sm">안녕하세요!</p>
                <h2 className="mt-0.5 text-lg font-black leading-snug text-[#1C1A1E] sm:mt-1 sm:text-2xl">
                  {currentUser.nickname}님
                </h2>
                {displayAccountId && (
                  <p className="mt-1 truncate text-xs text-gray-500 sm:mt-2 sm:text-sm">
                    {currentUser.username
                      ? `아이디 ${displayAccountId}`
                      : displayAccountId}
                  </p>
                )}

                {sanitizeOpenChatUrl(currentUser.openChatUrl) ? (
                  <p className="mt-2 inline-block max-w-full break-keep rounded-full bg-[#FEE500]/70 px-3 py-1 text-[11px] font-semibold leading-snug text-[#3C1E1E] sm:text-xs">
                    💬 카카오톡 오픈채팅 링크 등록됨
                  </p>
                ) : (
                  <p className="mt-2 break-keep text-[11px] leading-snug text-gray-500 sm:text-xs">
                    카카오톡 오픈채팅 링크가 아직 등록되지 않았어요.
                  </p>
                )}
              </div>
            </div>

            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
              <button
                type="button"
                onClick={openProfileEditor}
                className="w-full whitespace-nowrap rounded-full bg-[#FCE8EF] px-5 py-2.5 text-sm font-bold text-[#D66A94] transition hover:bg-[#F9DCE8] sm:w-auto sm:py-3"
              >
                프로필 수정
              </button>

              {currentUser.role === 'ADMIN' && (
                <Link
                  to="/admin"
                  className="inline-flex w-full items-center justify-center whitespace-nowrap rounded-full bg-[#D66A94] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#C25C86] sm:w-auto sm:py-3"
                >
                  🛡️ 관리자 대시보드
                </Link>
              )}
            </div>
          </div>

          {profileStatusMessage && (
            <p
              role="status"
              className="mt-4 rounded-2xl border border-[#F3DCE6] bg-[#FDF4F8] px-4 py-3 text-xs font-semibold leading-5 text-[#D66A94] sm:mt-6"
            >
              {profileStatusMessage}
            </p>
          )}

          {isEditingProfile && (
            <form
              onSubmit={handleSaveProfile}
              className="mt-6 rounded-3xl border border-gray-100 bg-[#FAF9FB] p-4 sm:mt-8 sm:p-6"
            >
              <h3 className="text-base font-bold text-[#1C1A1E] sm:text-lg">
                프로필 수정
              </h3>

              {profileError && (
                <p
                  role="alert"
                  className="mt-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-xs font-semibold leading-5 text-red-500"
                >
                  {profileError}
                </p>
              )}

              <div className="mt-5 flex flex-col items-center sm:mt-6">
                {editProfileImage ? (
                  <img
                    src={editProfileImage}
                    alt="프로필 미리보기"
                    className="h-24 w-24 rounded-full border-2 border-gray-100 object-cover sm:h-28 sm:w-28"
                  />
                ) : (
                  <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[#FCE8EF] text-4xl sm:h-28 sm:w-28 sm:text-5xl">
                    🧸
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />

                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="whitespace-nowrap rounded-full bg-[#D66A94] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#C25C86]"
                  >
                    사진 선택
                  </button>

                  {editProfileImage && (
                    <button
                      type="button"
                      onClick={() => setEditProfileImage(null)}
                      className="whitespace-nowrap rounded-full border border-gray-200 bg-white px-5 py-2.5 text-sm font-bold text-gray-600 transition hover:border-gray-300 hover:text-[#1C1A1E]"
                    >
                      사진 삭제
                    </button>
                  )}
                </div>

                <p className="mt-3 text-center text-[11px] text-gray-500 sm:text-xs">
                  JPG, PNG 등 이미지 파일 · 1MB 이하
                </p>
              </div>

              <div className="mt-6 sm:mt-7">
                <label
                  htmlFor="editNickname"
                  className="mb-2 block text-sm font-bold text-[#1C1A1E]"
                >
                  닉네임
                </label>

                <input
                  id="editNickname"
                  type="text"
                  value={editNickname}
                  onChange={(e) => setEditNickname(e.target.value)}
                  maxLength={15}
                  required
                  placeholder="새로운 닉네임을 입력해 주세요."
                  className="w-full min-w-0 rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#1C1A1E] outline-none placeholder:text-gray-400 focus:border-[#D66A94]"
                />
                <p className="mt-2 text-[11px] text-gray-500 sm:text-xs">
                  최대 15자까지 입력할 수 있어요.
                </p>
              </div>

              <div className="mt-5 sm:mt-6">
                <label
                  htmlFor="editOpenChatUrl"
                  className="mb-2 block break-keep text-sm font-bold text-[#1C1A1E]"
                >
                  카카오톡 오픈채팅 링크 (선택)
                </label>

                <input
                  id="editOpenChatUrl"
                  type="text"
                  inputMode="url"
                  value={editOpenChatUrl}
                  onChange={(e) => {
                    setEditOpenChatUrl(e.target.value)

                    if (openChatUrlError) {
                      setOpenChatUrlError('')
                    }
                  }}
                  maxLength={255}
                  placeholder="https://open.kakao.com/o/..."
                  className="w-full min-w-0 rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#1C1A1E] outline-none placeholder:text-gray-400 focus:border-[#D66A94]"
                />

                {openChatUrlError ? (
                  <p className="mt-2 break-keep text-[11px] font-semibold text-red-500 sm:text-xs">
                    {openChatUrlError}
                  </p>
                ) : (
                  <p className="mt-2 break-keep text-[11px] leading-snug text-gray-500 sm:text-xs sm:leading-normal">
                    https://open.kakao.com/ 로 시작하는 카카오톡 오픈채팅
                    주소만 등록할 수 있어요. 비워 두면 링크가 삭제돼요.
                  </p>
                )}

                <p className="mt-2 break-keep rounded-2xl bg-[#FDF4F8] px-4 py-3 text-[11px] leading-5 text-[#B8507A] sm:text-xs">
                  매칭이 확정된 교환 상대에게만 공개돼요. 채팅으로
                  주소·연락처를 우리 사이트에 남기지 않아도 돼요!
                </p>
              </div>

              <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:gap-3">
                <button
                  type="submit"
                  className="w-full rounded-full bg-[#D66A94] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#C25C86] sm:w-auto"
                >
                  변경사항 저장
                </button>

                <button
                  type="button"
                  onClick={() => setIsEditingProfile(false)}
                  className="w-full rounded-full border border-gray-200 bg-white px-6 py-3 text-sm font-bold text-gray-600 transition hover:border-gray-300 hover:text-[#1C1A1E] sm:w-auto"
                >
                  취소
                </button>
              </div>
            </form>
          )}

          <div className="mt-6 grid grid-cols-3 gap-2 border-t border-gray-100 pt-5 sm:mt-7 sm:gap-3 sm:pt-6">
            <div className="rounded-2xl bg-[#FAF9FB] px-2 py-3 text-center sm:p-4 sm:text-left">
              <p className="break-keep text-[11px] font-semibold leading-tight text-gray-500 sm:text-xs sm:font-bold">
                작성한 게시글
              </p>
              <p className="mt-1.5 text-lg font-black tabular-nums text-[#D66A94] sm:mt-2 sm:text-xl">
                {myPosts.length}개
              </p>
            </div>

            <div className="rounded-2xl bg-[#FAF9FB] px-2 py-3 text-center sm:p-4 sm:text-left">
              <p className="break-keep text-[11px] font-semibold leading-tight text-gray-500 sm:text-xs sm:font-bold">
                신청한 교환
              </p>
              <p className="mt-1.5 text-lg font-black tabular-nums text-[#D66A94] sm:mt-2 sm:text-xl">
                {myApplications.length}개
              </p>
            </div>

            <div className="rounded-2xl bg-[#FAF9FB] px-2 py-3 text-center sm:p-4 sm:text-left">
              <p className="break-keep text-[11px] font-semibold leading-tight text-gray-500 sm:text-xs sm:font-bold">
                찜한 게시글
              </p>
              <p className="mt-1.5 text-lg font-black tabular-nums text-[#D66A94] sm:mt-2 sm:text-xl">
                {myJjimPosts.length}개
              </p>
            </div>
          </div>
        </section>

        <section className="mt-8 sm:mt-10">
          <div className="mb-4 sm:mb-5">
            <h2 className="break-keep text-lg font-bold text-[#1C1A1E] sm:text-xl">
              ❤️ 내가 찜한 게시글
            </h2>
            <p className="mt-1 break-keep text-xs text-gray-500 sm:text-sm">
              마음에 들어서 저장해 둔 굿즈
            </p>
          </div>

          {jjimError && (
            <p
              role="alert"
              className="mb-4 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-xs font-semibold leading-5 text-red-500"
            >
              {jjimError}
            </p>
          )}

          {myJjimPosts.length === 0 ? (
            <div className="rounded-3xl border border-gray-100 bg-white px-5 py-10 text-center sm:py-12">
              <p className="text-4xl text-[#E9C6D5]">♡</p>
              <p className="mt-4 break-keep text-sm font-bold text-[#1C1A1E] sm:text-base">
                아직 찜한 게시글이 없어요.
              </p>
              <p className="mt-2 break-keep text-xs text-gray-500 sm:text-sm">
                마음에 드는 굿즈를 찜해 보세요!
              </p>
              <Link
                to="/"
                className="mt-5 inline-block rounded-full bg-[#D66A94] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#C25C86]"
              >
                굿즈 둘러보기
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
              {myJjimPosts.map((post) => (
                <div
                  key={post.id}
                  className="relative flex flex-col overflow-hidden rounded-3xl border border-gray-100 bg-white transition hover:-translate-y-1 hover:border-gray-200 hover:shadow-md"
                >
                  {isTradeCompleted(post) && (
                    <span className="pointer-events-none absolute left-2.5 top-2.5 z-10 rounded-full bg-[#1C1A1E]/85 px-2 py-0.5 text-[11px] font-semibold leading-none text-white shadow-sm sm:left-3 sm:top-3 sm:px-2.5 sm:py-1">
                      교환 완료
                    </span>
                  )}

                  <Link to={`/product/${post.id}`} className="flex flex-1 flex-col">
                    {post.images.length > 0 ? (
                      <img
                        src={post.images[0]}
                        alt={post.title}
                        className="h-32 w-full object-cover sm:h-40"
                      />
                    ) : (
                      <div className="flex h-32 items-center justify-center bg-[#FAF9FB] text-4xl sm:h-40 sm:text-5xl">
                        🎁
                      </div>
                    )}

                    <div className="flex flex-1 flex-col p-3 sm:p-4">
                      {renderAuthor(post)}
                      <p className="mt-2.5 truncate text-[11px] font-bold text-[#D66A94] sm:mt-3 sm:text-xs">
                        {post.category}
                      </p>
                      <h3 className="mt-1.5 truncate text-sm font-bold text-[#1C1A1E] sm:mt-2 sm:text-base">
                        {post.title}
                      </h3>
                      <p className="mt-1.5 truncate text-xs text-gray-500 sm:mt-2 sm:text-sm">
                        교환 희망: {post.wanted}
                      </p>
                      <div className="mt-3 flex items-center gap-1 border-t border-gray-100 pt-2.5 text-[11px] font-semibold text-[#D66A94] tabular-nums sm:pt-3 sm:text-xs">
                        <span>👥</span>
                        <span className="whitespace-nowrap">
                          신청 {post.applicationCount ?? 0}명
                        </span>
                      </div>
                    </div>
                  </Link>

                  <button
                    type="button"
                    onClick={() => handleRemoveJjim(post.id)}
                    aria-label="찜 취소"
                    title="찜 취소"
                    className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-lg leading-none text-[#D66A94] shadow-md transition hover:scale-110 sm:right-3 sm:top-3 sm:h-9 sm:w-9 sm:text-xl"
                  >
                    ♥
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="mt-8 sm:mt-10">
          <div className="mb-4 flex items-center justify-between gap-3 sm:mb-5">
            <div className="min-w-0">
              <h2 className="break-keep text-lg font-bold text-[#1C1A1E] sm:text-xl">
                📦 내가 작성한 게시글
              </h2>
              <p className="mt-1 break-keep text-xs text-gray-500 sm:text-sm">
                내가 등록한 교환 굿즈
              </p>
            </div>

            <Link
              to="/create"
              className="shrink-0 whitespace-nowrap rounded-full bg-[#FCE8EF] px-3 py-2 text-xs font-bold text-[#D66A94] transition hover:bg-[#F9DCE8] sm:px-4 sm:text-sm"
            >
              + 등록하기
            </Link>
          </div>

          {myPosts.length === 0 ? (
            <div className="rounded-3xl border border-gray-100 bg-white px-5 py-10 text-center sm:py-12">
              <p className="text-4xl">📦</p>
              <p className="mt-4 break-keep text-sm font-bold text-[#1C1A1E] sm:text-base">
                아직 작성한 게시글이 없어요.
              </p>
              <p className="mt-2 break-keep text-xs text-gray-500 sm:text-sm">
                첫 번째 교환 게시글을 등록해 보세요!
              </p>
              <Link
                to="/create"
                className="mt-5 inline-block rounded-full bg-[#D66A94] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#C25C86]"
              >
                교환 등록하기
              </Link>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
              {myPosts.map((post) => (
                <Link
                  key={post.id}
                  to={`/product/${post.id}`}
                  className="relative block overflow-hidden rounded-3xl border border-gray-100 bg-white transition hover:-translate-y-1 hover:border-gray-200 hover:shadow-md"
                >
                  {isTradeCompleted(post) && (
                    <span className="pointer-events-none absolute left-2.5 top-2.5 z-10 rounded-full bg-[#1C1A1E]/85 px-2 py-0.5 text-[11px] font-semibold leading-none text-white shadow-sm sm:left-3 sm:top-3 sm:px-2.5 sm:py-1">
                      교환 완료
                    </span>
                  )}

                  {post.images.length > 0 ? (
                    <img
                      src={post.images[0]}
                      alt={post.title}
                      className="h-40 w-full object-cover sm:h-48"
                    />
                  ) : (
                    <div className="flex h-40 items-center justify-center bg-[#FAF9FB] text-5xl sm:h-48">
                      🎁
                    </div>
                  )}

                  <div className="p-4 sm:p-5">
                    {renderAuthor(post)}
                    <p className="mt-2.5 truncate text-[11px] font-bold text-[#D66A94] sm:mt-3 sm:text-xs">
                      {post.category}
                    </p>
                    <h3 className="mt-1.5 truncate text-sm font-bold text-[#1C1A1E] sm:mt-2 sm:text-base">
                      {post.title}
                    </h3>
                    <p className="mt-1.5 truncate text-xs text-gray-500 sm:mt-2 sm:text-sm">
                      교환 희망: {post.wanted}
                    </p>
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-gray-100 pt-3">
                      <span className="shrink-0 whitespace-nowrap text-[11px] text-gray-500 tabular-nums sm:text-xs">
                        {formatKstDate(post.createdAt)}
                      </span>
                      <span className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-semibold text-[#D66A94] tabular-nums sm:text-xs">
                        <span>👥</span>
                        <span>신청 {post.applicationCount ?? 0}명</span>
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="mt-10 sm:mt-12">
          <div className="mb-4 sm:mb-5">
            <h2 className="break-keep text-lg font-bold text-[#1C1A1E] sm:text-xl">
              💌 내가 신청한 교환
            </h2>
            <p className="mt-1 break-keep text-xs text-gray-500 sm:text-sm">
              다른 회원에게 신청한 교환 내역
            </p>
          </div>

          {myApplications.length === 0 ? (
            <div className="rounded-3xl border border-gray-100 bg-white px-5 py-10 text-center sm:py-12">
              <p className="text-4xl">💌</p>
              <p className="mt-4 break-keep text-sm font-bold text-[#1C1A1E] sm:text-base">
                아직 신청한 교환이 없어요.
              </p>
              <p className="mt-2 break-keep text-xs text-gray-500 sm:text-sm">
                마음에 드는 굿즈를 찾아 교환을 신청해 보세요!
              </p>
              <Link
                to="/"
                className="mt-5 inline-block rounded-full bg-[#D66A94] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#C25C86]"
              >
                굿즈 둘러보기
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:gap-4">
              {myApplications.map((application) => (
                <Link
                  key={application.id}
                  to={`/product/${application.postId}`}
                  className="block rounded-3xl border border-gray-100 bg-white p-4 transition hover:border-gray-200 hover:shadow-md sm:p-6"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none sm:px-3 sm:text-xs ${
                        application.status === 'accepted'
                          ? 'bg-green-100 text-green-700'
                          : application.status === 'rejected' ||
                              application.status === 'cancelled'
                            ? 'bg-gray-100 text-gray-500'
                            : 'bg-[#FCE8EF] text-[#D66A94]'
                      }`}
                    >
                      {application.status === 'accepted'
                        ? '수락됨'
                        : application.status === 'cancelled'
                          ? '매칭 취소됨'
                          : application.status === 'rejected'
                            ? '거절됨'
                            : '교환 신청'}
                    </span>
                    <span className="shrink-0 whitespace-nowrap text-[11px] text-gray-500 tabular-nums sm:text-xs">
                      {formatKstDate(application.date ?? application.createdAt ?? '')}
                    </span>
                  </div>

                  <h3 className="mt-3 break-keep text-sm font-bold text-[#1C1A1E] sm:mt-4 sm:text-base">
                    신청한 굿즈: {application.item}
                  </h3>

                  <p className="mt-1.5 break-keep text-xs text-gray-500 sm:mt-2 sm:text-sm">
                    굿즈 상태: {application.condition}
                  </p>

                  <p className="mt-2.5 whitespace-pre-wrap break-keep text-sm leading-6 text-gray-600 sm:mt-3">
                    {application.message}
                  </p>

                  <p className="mt-3 text-xs font-bold text-[#D66A94] sm:mt-4">
                    게시글 확인하기 →
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="mt-10 rounded-3xl border border-gray-100 bg-white p-4 shadow-sm sm:mt-12 sm:p-9">
          <div className="rounded-2xl border border-gray-100 bg-[#FAF9FB] p-4 sm:p-6">
            <h2 className="break-keep text-base font-bold text-[#1C1A1E] sm:text-lg">
              🔔 푸시 알림 설정
            </h2>

            <p className="mt-2 break-keep text-xs leading-5 text-gray-500 sm:text-sm sm:leading-6">
              교환 신청이나 새로운 채팅이 도착하면 브라우저 알림으로 알려드려요.
            </p>

            <button
              type="button"
              onClick={handleEnablePush}
              disabled={isPushLoading}
              className="mt-4 w-full rounded-full bg-[#D66A94] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#C25C86] disabled:opacity-50 sm:mt-5 sm:w-auto"
            >
              {isPushLoading ? '알림 설정 중...' : '푸시 알림 켜기'}
            </button>

            {pushStatusMessage && (
              <p
                role="status"
                className="mt-4 rounded-2xl border border-[#F3DCE6] bg-[#FDF4F8] px-4 py-3 text-xs font-semibold leading-5 text-[#D66A94]"
              >
                {pushStatusMessage}
              </p>
            )}
          </div>

          <h2 className="mt-6 text-lg font-bold text-[#1C1A1E] sm:mt-8 sm:text-xl">
            계정 관리
          </h2>

          <div className="mt-4 flex flex-col gap-2 sm:mt-6 sm:flex-row sm:gap-4">
            <button
              type="button"
              onClick={openLogoutConfirm}
              disabled={logoutConfirmOpen}
              className="w-full rounded-2xl border border-gray-200 px-6 py-3.5 text-sm font-bold text-[#1C1A1E] transition hover:border-gray-300 hover:bg-[#FAF9FB] disabled:opacity-50 sm:w-auto sm:py-4"
            >
              로그아웃
            </button>

            <button
              type="button"
              onClick={() => {
                setShowDeleteForm((previous) => !previous)
                setDeleteConfirmOpen(false)
                setDeleteError('')
                setDeletePassword('')
              }}
              className="w-full rounded-2xl border border-red-200 px-6 py-3.5 text-sm font-bold text-red-500 hover:bg-red-50 sm:w-auto sm:py-4"
            >
              회원탈퇴
            </button>
          </div>

          {logoutConfirmOpen && (
            <div className="mt-4 rounded-2xl border border-[#F3DCE6] bg-[#FDF4F8] p-4 sm:mt-5 sm:p-5">
              <p className="text-sm font-bold text-[#1C1A1E]">
                정말 로그아웃할까요?
              </p>
              <p className="mt-1 break-keep text-xs leading-5 text-gray-500">
                이 기기에서 로그아웃되고 홈으로 이동해요.
              </p>

              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setLogoutConfirmOpen(false)}
                  className="w-full rounded-full border border-gray-200 bg-white py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-[#FAF9FB] sm:w-auto sm:px-6"
                >
                  취소
                </button>

                <button
                  type="button"
                  onClick={handleConfirmLogout}
                  className="w-full rounded-full bg-[#D66A94] py-2.5 text-sm font-bold text-white transition hover:bg-[#C25C86] sm:w-auto sm:px-6"
                >
                  네, 로그아웃
                </button>
              </div>
            </div>
          )}

          {showDeleteForm && (
            <form
              onSubmit={handleDeleteAccount}
              className="mt-6 rounded-2xl bg-red-50 p-4 sm:mt-7 sm:p-6"
            >
              {deleteConfirmOpen ? (
                <>
                  <h3 className="text-sm font-bold text-red-600 sm:text-base">
                    정말 회원탈퇴를 진행할까요?
                  </h3>

                  <p className="mt-2 break-keep text-xs leading-5 text-gray-600 sm:text-sm sm:leading-6">
                    탈퇴한 계정은 복구할 수 없습니다.
                  </p>

                  {deleteError && (
                    <p
                      role="alert"
                      className="mt-3 rounded-xl border border-red-100 bg-white px-4 py-3 text-xs font-semibold leading-5 text-red-500"
                    >
                      {deleteError}
                    </p>
                  )}

                  <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:gap-3">
                    <button
                      type="button"
                      onClick={handleCancelDeleteConfirm}
                      disabled={isDeleting}
                      className="w-full rounded-xl border border-gray-200 bg-white px-6 py-3 text-sm font-bold text-gray-500 disabled:opacity-50 sm:w-auto"
                    >
                      취소
                    </button>

                    <button
                      type="button"
                      onClick={handleConfirmDeleteAccount}
                      disabled={isDeleting}
                      className="w-full rounded-xl bg-red-500 px-6 py-3 text-sm font-bold text-white hover:bg-red-600 disabled:opacity-50 sm:w-auto"
                    >
                      {isDeleting ? '탈퇴 처리 중...' : '네, 탈퇴할게요'}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <h3 className="text-sm font-bold text-red-600 sm:text-base">
                    회원탈퇴 확인
                  </h3>

                  <p className="mt-2 break-keep text-xs leading-5 text-gray-500 sm:text-sm sm:leading-6">
                    본인 확인을 위해 현재 비밀번호를 입력해 주세요.
                  </p>

                  <input
                    type="password"
                    value={deletePassword}
                    onChange={(e) => {
                      setDeletePassword(e.target.value)

                      if (deleteError) {
                        setDeleteError('')
                      }
                    }}
                    placeholder="현재 비밀번호"
                    className="mt-4 w-full min-w-0 rounded-xl border border-red-100 bg-white px-4 py-3.5 text-sm outline-none focus:border-red-300 sm:mt-5 sm:py-4"
                  />

                  {deleteError && (
                    <p
                      role="alert"
                      className="mt-3 rounded-xl border border-red-100 bg-white px-4 py-3 text-xs font-semibold leading-5 text-red-500"
                    >
                      {deleteError}
                    </p>
                  )}

                  <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:gap-3">
                    <button
                      type="submit"
                      disabled={isDeleting}
                      className="w-full rounded-xl bg-red-500 px-6 py-3 text-sm font-bold text-white hover:bg-red-600 disabled:opacity-50 sm:w-auto"
                    >
                      회원탈퇴 진행
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowDeleteForm(false)
                        setDeleteConfirmOpen(false)
                        setDeleteError('')
                        setDeletePassword('')
                      }}
                      className="w-full rounded-xl border border-gray-200 bg-white px-6 py-3 text-sm font-bold text-gray-500 sm:w-auto"
                    >
                      취소
                    </button>
                  </div>
                </>
              )}
            </form>
          )}
        </section>
      </div>
    </main>
  )
}

export default MyPage
