# GOODS SWAP 🎁

> 치이카와 · 아이돌 · 애니 · 쿠지 캐릭터 굿즈를 1:1로 맞교환하는 웹 플랫폼

**GOODS SWAP**은 가지고 있는 굿즈와 원하는 굿즈를 1:1로 맞교환할 수 있는 풀스택 웹 서비스입니다.
개인정보를 최소한으로만 받고(아이디·닉네임·비밀번호), 대화는 카카오톡 오픈채팅 링크로 넘겨 **서버에 채팅·배송지를 남기지 않습니다.** 그 위에 교환 신청·수락/거절, 알림, 신고 누적 자동 제재, 관리자 대시보드, 교환터·후기·신뢰 배지까지 실제 운영에 필요한 흐름을 end-to-end로 구현했습니다.

| 구분 | 주소 |
| --- | --- |
| 🌐 서비스 (Vercel) | https://goods-swap.vercel.app |
| ⚙️ API (Railway) | https://goods-swap-production.up.railway.app |
| 💻 저장소 (GitHub) | https://github.com/wlstn5555/goods-swap |

---

## 🧱 기술 스택

| 구분 | 기술 |
| --- | --- |
| **Frontend** | React 19 · TypeScript · Vite · Tailwind CSS 4 · React Router 7 · Firebase(푸시) |
| **Backend** | Java 21 · Spring Boot 4 · Spring Security · Spring Data JPA · JWT (jjwt 0.12.6) · BCrypt |
| **Database** | PostgreSQL (Hibernate `ddl-auto=update`, 운영에서는 `JPA_DDL_AUTO`로 제어) |
| **Infra** | Vercel(프론트) · Railway(백엔드 Docker + PostgreSQL) |
| **Test** | JUnit 5 (JUnit Jupiter) · Mockito (`@ExtendWith(MockitoExtension.class)`) |
| **Docs / Tools** | Markdown 운영정책·배포 가이드 · Git / GitHub PR 워크플로 · Maven Wrapper · npm |

### 아키텍처 한눈에 보기

```
[사용자 브라우저]
      │  https://goods-swap.vercel.app  (Vercel · React SPA)
      ▼
[React SPA] ── JWT Bearer / VITE_API_BASE_URL ──▶ [Spring Boot API] ──▶ [PostgreSQL]
                                                   (Railway · Docker)     (Railway)
```

---

## ✨ 핵심 기능

### 1. 회원 · 인증 — 최소 개인정보 수집 (PR #11, #12)
- 회원가입은 **아이디(영문 소문자·숫자·`_`·`-`, 4~20자) · 닉네임 · 비밀번호**만 받습니다. 이메일·생년월일을 받지 않습니다.
- 기존 이메일 가입 계정과 관리자 계정은 그대로 로그인할 수 있도록 **아이디 → 이메일 순으로 조회**하는 하위 호환을 유지합니다(신규 회원은 서버 내부 placeholder 이메일만 저장하고 화면·API에 노출하지 않음).
- 비밀번호는 BCrypt 해시 저장, JWT Bearer 토큰 인증(`JwtAuthenticationFilter`), 로그인·내 정보 응답에 `role`(`USER`/`ADMIN`) 포함.
- 아이디·비밀번호 찾기는 운영자 이메일을 노출하지 않고 **1:1 문의(`/inquiry`)** 로 안내합니다.
- 마이페이지: 프로필 사진·닉네임·오픈채팅 링크 수정, 찜한 글, 작성한 글, 신청한 교환, 회원탈퇴.

### 2. 교환 게시글 · 1:1 신청 · 수락/거절 (PR #1, #6, #18, #19)
- 카테고리(치이카와 · 아이돌 · 쿠지 · 애니)별 목록·검색·상세, 사진 최대 3장, 상태·교환 희망 굿즈·거래 방식·지역 등록/수정/삭제.
- 교환 신청은 **게시글 1건에 1:1**로 접수되고, 작성자는 신청을 **수락** 또는 **거절**할 수 있습니다.
  - 수락 시 나머지 대기 신청은 자동 거절, 거절 시 신청자에게 DB 알림(`application_rejected`) 발송.
  - 본인 글 신청·중복 신청·숨김/삭제/교환 완료 글 신청·제재 계정 신청 차단, 오류는 `401/403/404/409/400` + `{"message"}` JSON으로 통일.
- 작성자 전용 신청 목록(`GET /api/applications/post/{postId}`)과 공개 신청 수(`GET /api/applications/post/{postId}/count`), 내 신청 내역(`GET /api/applications/my`)을 분리.
- **신청인 수 배치 조회**: 목록 응답의 `applicationCount`는 `trade_applications`를 `GROUP BY` 집계 쿼리 한 번으로 채워 N+1 없이 내려줍니다(상세는 `countByPostId` 단건 집계).
- 알림은 DB(`user_notifications`)에 저장하고 앱 내 알림 화면에서 읽음 처리합니다.

### 3. 카카오톡 오픈채팅 링크 연결 (PR #10)
- 자체 채팅 UI를 걷어내고, 각자 마이페이지에 `https://open.kakao.com/...` 오픈채팅 링크를 등록해 **매칭이 확정된 당사자 본인과 상대방에게만** 링크를 내려줍니다(`myOpenChatUrl` / `partnerOpenChatUrl`). 공개 교환터·게시글 응답에는 포함하지 않습니다.
- 서버·프론트 양쪽에서 `https://open.kakao.com/`로 시작하는 HTTPS 주소만 허용합니다(`http://`, `javascript:`, 유사 도메인 `open.kakao.com.evil.com`, 공백 포함, 255자 초과 차단 — `OpenChatUrlValidationTest`).
- **DB에 채팅 메시지·배송지 정보 0바이트**: 대화와 주소 교환은 카카오톡에서 일어나고 서비스는 링크 연결만 담당합니다.

### 4. 교환 완료 · 교환터 · 후기 · 신뢰 배지 (PR #3, #16, #25)
- 신청 수락 후에는 카카오톡 오픈채팅에서 배송 방법과 택배 인증 사진을 주고받고, 양쪽 모두 **`교환 완료`** 를 누르면 **거래 완료** 처리 → 상대방 **후기 작성(별점 + 내용)**. (PR #25에서 운송장 입력 UI를 제거하고, 한쪽만 누르면 `완료 대기 중`으로 표시)
- 교환 완료는 한쪽만 누르면 그쪽 완료(`owner_done` / `applicant_done`)만 기록하고, 양쪽 모두 누르면 `completed`와 완료 시각을 남깁니다. 운송장 번호는 입력받지 않으며, 기존 `trade_matches` 운송장 컬럼은 그대로 둡니다.
- 교환 완료된 게시글은 `tradeCompleted` 파생 값과 함께 **`교환 완료` 배지**로 목록·상세·교환터에 계속 노출되며, 새 신청은 `409`로 차단됩니다(작성자 삭제는 유지).
- 교환터(`/shop/:userId`): 공개 프로필, 등록 굿즈, 후기 목록, 평균 별점, 교환 완료 횟수. 신뢰 배지 `새싹 교환러 → 안심 교환러 → 단골 교환러 → 베스트 교환러`.

### 5. 신고 · 단계별 자동 제재 · 운영정책 (PR #2, #5)
- 게시글 신고: 본인 글 불가(`403`), 중복 불가(`409`), 사유 필수(`400`).
- **신고 3건 → 숨김(`hidden`)**, **5건 → 삭제(`deleted`) + 위반 횟수 +1**, **삭제 위반 3회 → 7일 정지**, **5회 → 영구 정지**. 각 단계마다 작성자에게 DB 알림.
- 정책은 [`docs/OPERATING_POLICY.md`](docs/OPERATING_POLICY.md)에 문서화.

### 6. 관리자 대시보드 (PR #5, #14, #15)
- `ADMIN` 전용 `/admin`: 신고 게시글 요약(접수/임시 숨김/강제 삭제/제재 회원), 상태 탭 필터, 게시글 복구·강제 삭제(사유 입력)·계정 제한 해제.
- **💌 1:1 문의** 탭: 비로그인도 접수 가능한 `/inquiry` 문의(유형·연락처·닉네임·내용) 조회 및 처리 완료(`PATCH /api/admin/inquiries/{id}/resolve`).
- **👥 회원 현황** 탭: 최신 가입순 회원 목록·권한·제재 상태·위반 횟수. 응답에 비밀번호 해시·오픈채팅 링크·생년월일·placeholder 이메일을 포함하지 않습니다(`AdminServiceTest`).

### 7. 업로드 이미지 자동 압축 (PR #17)
- 게시글·신청·프로필 사진을 브라우저 Canvas로 **긴 변 최대 1200px(프로필 512px) JPEG**로 리사이즈·압축한 뒤 저장합니다(`frontend/src/utils/imageCompress.ts`).
- 실측: 게시글 사진 1장 **4.1MB → 약 0.1MB** (약 97% 감소). 투명 PNG는 흰 배경을 채워 JPEG로 변환하고, GIF는 애니메이션 보존을 위해 원본 유지.
- 현재 저장 방식과 외부 스토리지 전환 계획은 아래 [이미지 저장 구조 개선 계획](#-이미지-저장-구조-개선-계획) 참고.

### 8. 작성자 프로필 실시간 동기화 (PR #21)
- 게시글 응답의 `authorProfileImage`·`authorNickname`을 작성 시점 스냅샷이 아니라 `users` 테이블의 **최신 값**으로 채웁니다(`AuthorProfileSyncService`).
- 목록은 `userRepository.findAllById` 1회 배치 조회로 N+1 없이 처리하고, 탈퇴·없는 회원은 기존 스냅샷 값을 유지합니다.

### 9. 관심 키워드 알림 (PR #4)
- 최대 10개까지 관심 키워드 등록(2~20자, 중복 불가). 새 게시글이 등록되면 일치하는 회원에게 자동 알림.

### 10. 약관 · 개인정보처리방침 · 1:1 문의 (PR #7, #9)
- `/terms` 이용약관, `/privacy` 개인정보처리방침(실제 처리 데이터에 맞게 정비), 회원가입 동의, OG 태그, 배포 가이드([`docs/DEPLOY_GUIDE.md`](docs/DEPLOY_GUIDE.md)).

---

## 🖼️ 이미지 저장 구조 개선 계획

현재 이미지는 압축된 **Base64 Data URL 문자열** 그대로 PostgreSQL `TEXT` 컬럼(`trade_posts.images`, `trade_applications.images`, `users.profile_image`)에 저장됩니다. 압축(PR #17)으로 용량은 크게 줄었지만, 데이터가 커질수록 DB 비대화·응답 크기·백업 비용 문제가 생기므로 **외부 오브젝트 스토리지(Cloudinary / AWS S3 / Cloudflare R2)로의 전환**을 설계했습니다.

| 항목 | 현재 (Base64 in DB) | 전환 후 (오브젝트 스토리지 + CDN) |
| --- | --- | --- |
| 저장 위치 | PostgreSQL `TEXT` 컬럼 | Cloudinary / S3 / R2, DB에는 키·URL만 |
| 목록 응답 | 이미지 문자열 포함 → JSON 비대 | URL 문자열만 → 가볍고 캐시 가능 |
| 이미지 변환·리사이즈 | 매번 원본 그대로 전송 | CDN 리사이즈·포맷 변환(WebP/AVIF) |
| 삭제·수명주기 | 행 삭제 시 함께 삭제 | 오브젝트 키 기반 정리·수명주기 규칙 |

- 상세 설계(현재 구조 분석, 한계, 세 후보 비교, 업로드/삭제 API 계약, DB·프론트 마이그레이션 단계, 보안·비용·롤백): **[`docs/IMAGE_STORAGE_ARCHITECTURE.md`](docs/IMAGE_STORAGE_ARCHITECTURE.md)**

---

## 🔧 주요 트러블슈팅 & 보안 설계 결정

실제 개발·운영 중 겪고 해결한 사례입니다.

### 1. 개인정보 최소화 — 받지 않는 것부터 정하기
- **문제**: 자체 채팅·배송지 입력을 두면 이름·주소·연락처가 DB에 쌓이고, 유출 시 피해가 커집니다. 카카오 OAuth는 닉네임·이메일 등 추가 수집과 심사 부담이 있었습니다.
- **결정**: 회원가입은 아이디·닉네임·비밀번호만. 대화는 카카오톡 오픈채팅 링크로 위임하고 링크는 매칭 당사자에게만 노출. 실명·전화번호·주소·주민등록번호·카드 정보는 수집하지 않음. 쓰지 않는 카카오 OAuth/자체 채팅 PR #8은 닫음.
- **결과**: DB에 남는 개인정보가 로그인 식별자와 닉네임 수준으로 최소화됐고, 개인정보처리방침(PR #9)도 실제 처리와 일치시켰습니다.

### 2. CORS `PATCH` 누락으로 관리자 문의 처리 차단
- **문제**: 1:1 문의 처리 완료(`PATCH /api/admin/inquiries/{id}/resolve`)가 브라우저에서 CORS preflight 단계에서 막혔습니다.
- **원인**: `SecurityConfig` CORS `allowedMethods`에 `GET/POST/PUT/DELETE/OPTIONS`만 있고 **`PATCH`가 빠져** 있었습니다.
- **해결**: `allowedMethods`에 `PATCH` 추가. `ALLOWED_ORIGINS`는 환경변수로 분리해 Vercel 주소·로컬 주소를 콤마로 관리합니다.

### 3. `localStorage` → DB 전환 (신청인 수·찜·매칭)
- **문제**: "신청 N명"을 브라우저 `localStorage`로 세다 보니 다른 사용자의 신청이 보이지 않아 숫자가 부정확했습니다.
- **해결**: `trade_applications`를 서버에서 실제 집계(`GROUP BY` 배치, PR #18)해 응답에 `applicationCount`로 내려주고, 찜·알림·매칭도 DB(`jjims`, `user_notifications`, `trade_matches`) 기반으로 전환(PR #6). 로그인 토큰만 `localStorage`에 둡니다.

### 4. Base64 업로드 용량 → 클라이언트 압축 (PR #17)
- **문제**: 원본 사진이 Data URL Base64로 DB에 들어가 한 장에 수 MB, 목록 응답이 무거워졌습니다.
- **해결**: 업로드 시점에 Canvas로 긴 변 1200px JPEG(품질 0.78)로 압축. **4.1MB → 약 0.1MB** 실측. GIF는 원본 유지, 투명 PNG는 흰 배경 합성. 근본 해결은 외부 스토리지 전환 계획으로 이어집니다.

### 5. 교환 신청 권한 분리 (PR #1)
- **문제**: 화면에 필요한 "신청 개수"와 작성자 전용 "신청 목록"이 한 API에 섞여, 비로그인·신청자가 호출하면 `401/403`으로 화면이 깨졌습니다.
- **해결**: 공개 count API(`permitAll`)·내 신청 목록·작성자 신청 목록을 분리하고 오류 상태코드를 일관화했습니다.

### 6. Vercel `VITE_` 환경변수는 빌드 시점에 고정
- **문제/주의**: `VITE_API_BASE_URL`, `VITE_CONTACT_EMAIL`은 빌드 시 번들에 포함됩니다. Vercel에서 값을 바꿔도 **Redeploy** 전에는 반영되지 않고, `frontend/`를 Root Directory로 지정해야 `vercel.json` SPA rewrite가 적용됩니다.

### 7. 민감 정보 환경변수 분리 · PowerShell `npm.ps1` 실행 정책
- `application.properties`의 `DB_PASSWORD`, `JWT_SECRET`, `ALLOWED_ORIGINS`를 환경변수로 분리하고 `.env*`를 `.gitignore`에 추가.
- Windows PowerShell에서 `npm.ps1`이 실행 정책에 막히면 `npm.cmd`를 사용합니다.

---

## 🧪 테스트

핵심 비즈니스 로직은 외부 의존성 없이 **JUnit 5 + Mockito** 단위 테스트로 검증합니다(`backend/src/test/java/goods_swap_backend/service/`).

| 테스트 | 검증 내용 |
| --- | --- |
| `TradeApplicationServiceTest` | 본인 글·중복·교환 완료 글 신청 차단, 신청 목록 권한, 수락 시 나머지 자동 거절, 거절 성공/이미 처리됨(`409`)/비작성자 차단, 알림 실패 시 거절 유지 |
| `TradeApplicationCountServiceTest` | 목록 신청 건수를 `GROUP BY` 1회 조회로 배치 집계(없으면 0), 상세는 `countByPostId`, 빈 목록은 조회 안 함 |
| `TradePostServiceTest` | 교환 완료 글 포함·숨김/삭제 제외, `tradeCompleted`·`applicationCount` 채움, 작성자 삭제 |
| `TradeMatchServiceTest` | 한쪽 완료 시 `owner_done`/`applicant_done` 대기, 양쪽 완료 시 `completed`·완료 시각 기록, 게시글은 `active` 유지 |
| `ShopServiceTest` | 교환터 목록에 교환 완료 글 유지, 숨김/삭제만 제외, `applicationCount` 채움 |
| `ReportServiceTest` | 본인 글·중복 신고 차단, 3건 숨김, 5건 삭제 + 위반 +1, 위반 3회 7일 정지, 5회 영구 정지, 각 알림 생성 |
| `AdminServiceTest` | 회원 목록 응답에 안전한 필드만 포함(비밀번호 해시·오픈채팅 링크·생년월일·placeholder 이메일 비노출) |
| `InquiryServiceTest` | 비로그인 문의 접수, 로그인 시 `userId` 저장, 유형 검증, 필수값·길이 검증(경계값 허용) |
| `OpenChatUrlValidationTest` | `https://open.kakao.com/`만 허용, 빈 값은 삭제, `http://`·`javascript:`·유사 도메인·공백·255자 초과 차단, 저장된 잘못된 값은 응답에서 숨김 |
| `AuthorProfileSyncServiceTest` | 목록을 `findAllById` 1회로 최신 프로필·닉네임 반영, 없는 회원은 스냅샷 유지, 사진 제거 시 `null` 반영, 단건 조회 |

```powershell
cd backend
.\mvnw.cmd test
```

---

## 📁 프로젝트 구조

```
goods-swap/
├── backend/
│   ├── pom.xml · Dockerfile
│   └── src/
│       ├── main/java/goods_swap_backend/
│       │   ├── config/       SecurityConfig(CORS·permitAll), WebConfig
│       │   ├── controller/   User, TradePost, TradeApplication, TradeMatch, TradeReview,
│       │   │                 Shop, Jjim, Report, KeywordAlert, Inquiry, Admin, Chat
│       │   ├── entity/       User, TradePost, TradeApplication, TradeMatch, TradeReview,
│       │   │                 Report, KeywordAlert, UserNotification, Jjim, Inquiry, ChatMessage
│       │   ├── repository/   JPA Repository (GROUP BY / findAllById 배치 집계 포함)
│       │   ├── security/     JwtAuthenticationFilter
│       │   └── service/      User, TradePost, TradeApplication(Count), TradeMatch,
│       │                     TradeReview, TradeCompletion, Shop, AuthorProfileSync,
│       │                     Report, KeywordAlert, Inquiry, Admin, Jwt
│       ├── main/resources/application.properties
│       └── test/java/goods_swap_backend/service/  (단위 테스트 10종)
├── frontend/
│   ├── vercel.json (SPA rewrite) · .env.example
│   └── src/
│       ├── page/             Home, Category, ProductDetail, CreateTradePost, ManageApplications,
│       │                     UserShopPage, MyPage, Login, Signup, FindId, FindPassword,
│       │                     Inquiry, Notifications, AdminPage, Terms, Privacy
│       ├── components/       Header, BottomNav, Footer, AccountRecoveryGuide
│       └── utils/            authStorage, applicationApi, tradePostApi, reportApi, shopApi,
│                             keywordApi, matchApi, inquiryApi, adminApi, imageCompress, openChatUrl ...
├── docs/
│   ├── OPERATING_POLICY.md
│   ├── DEPLOY_GUIDE.md
│   └── IMAGE_STORAGE_ARCHITECTURE.md
└── README.md
```

---

## 🚀 로컬 실행 방법 (Windows PowerShell 기준)

### 1. 환경변수 설정

민감 정보는 `application.properties`에 직접 쓰지 않고 환경변수로 분리합니다.

```powershell
$env:DB_PASSWORD = "postgres-비밀번호"
$env:JWT_SECRET  = "32바이트-이상의-충분히-긴-임의의-문자열-예시-0123456789"
```

> `JWT_SECRET`은 HS256 서명 키로 사용되므로 **32바이트(256bit) 이상**이어야 합니다.
> 영구 적용이 필요하면 `setx DB_PASSWORD "..."`로 등록하세요.

### 2. PostgreSQL 준비
- PostgreSQL 설치 후 `goods_swap` 데이터베이스를 생성합니다.
- `spring.jpa.hibernate.ddl-auto=update` 설정으로 테이블이 자동 생성됩니다.

### 3. 백엔드 실행

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

- 기본 포트: `http://localhost:8080`
- CORS 허용 origin: `http://localhost:5173` (`ALLOWED_ORIGINS`로 변경)

### 4. 프론트엔드 실행

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

- 접속 주소: `http://localhost:5173` (`.env`의 `VITE_API_BASE_URL` 기본값 `http://localhost:8080`)

---

## 🛡️ 관리자 계정 설정

관리자 대시보드는 `users.role = 'ADMIN'`인 계정만 접근할 수 있습니다.
회원가입 후 아래 SQL 한 줄로 관리자 권한을 부여하세요(신규 가입은 `username`, 기존 이메일 계정은 `email` 기준).

```sql
UPDATE users SET role = 'ADMIN' WHERE username = '내아이디';
-- 기존 이메일 계정: UPDATE users SET role = 'ADMIN' WHERE email = 'you@example.com';
```

- 기존 DB의 `role` 값이 `NULL`이어도 서버는 `effectiveRole()`로 `USER`로 안전하게 처리합니다(null-safe).
- 되돌리려면 같은 조건으로 `role = 'USER'`로 변경합니다.

### 관리자 페이지 PC 테스트 체크리스트
1. 일반 계정으로 `/admin` 접속 → `🔒 관리자 권한이 필요해요` 안내 확인
2. 관리자 계정으로 로그인 → 마이페이지의 `🛡️ 관리자 대시보드` 버튼 또는 `/admin` 진입
3. 요약 카드·탭(전체/숨김/삭제/활성)·게시글 카드 확인
4. 신고 3건 누적 → `숨김` → **게시글 복구** → `활성` 복귀 + 작성자 알림 확인
5. 신고 5건 누적 글 → **강제 삭제**(사유 입력) → `삭제`, 위반 횟수 +1, 알림 확인
6. 정지·영구정지 계정 → **계정 제한 해제** → `정상` 복귀 + 알림 확인
7. **💌 1:1 문의** 탭 → 문의 확인 → **처리 완료** (`PATCH` CORS 동작 포함)
8. **👥 회원 현황** 탭 → 최신 가입순 목록·검색·상태 배지, 응답에 민감 필드 미포함 확인
9. 새로고침 후에도 권한·상태 유지 확인

---

## 📜 PR 히스토리

| PR | 브랜치 | 내용 |
| --- | --- | --- |
| #1 | `fix/application-permissions-and-count` | 교환 신청 권한 분리, 공개 count API |
| #2 | `feat/report-and-moderation` | 신고 접수, 단계별 자동 제재, 운영정책, DB 알림 |
| #3 | `feat/trade-completion-reviews-shop` | 교환터, 운송장 공유, 거래 완료, 후기·신뢰 배지 |
| #4 | `feat/keyword-alerts` | 관심 키워드 등록·삭제, 새 게시글 매칭 알림 |
| #5 | `feat/admin-readme-tests` | 관리자 대시보드, 오류 상태코드 일관화, 단위 테스트, README |
| #6 | `feat/jjim-chat-db` | 찜·채팅 메시지 PostgreSQL DB 연동 |
| #7 | `feat/deploy-ready-and-policies` | 배포 설정(Dockerfile·vercel.json), 이용약관·개인정보처리방침, OG 태그, 배포 가이드 |
| #8 | `feat/kakao-login-and-chat-safety` | (닫음) 카카오 OAuth·자체 채팅 보호 — 최소 개인정보·오픈채팅 방향으로 전환 |
| #9 | `docs/refine-privacy-policy` | 실제 데이터 처리에 맞게 개인정보처리방침 정비 |
| #10 | `feat/openchat-link-handoff` | 매칭 당사자 간 카카오톡 오픈채팅 링크 연결, 자체 채팅 UI 제거 |
| #11 | `feat/username-signup-minimal-privacy` | 아이디·닉네임·비밀번호 최소 수집 가입·로그인(이메일·생년월일 제거) |
| #12 | `fix/account-recovery-minimal-privacy` | 최소 개인정보 가입에 맞게 아이디·비밀번호 찾기 안내 전환 |
| #13 | `fix/account-recovery-contact-pending` | (닫음) 아이디 찾기 운영자 이메일 숨김·문의 채널 안내 → #12·#14로 반영 |
| #14 | `feat/one-on-one-inquiry` | 1:1 문의 접수, 관리자 문의 조회·처리 완료 |
| #15 | `feat/admin-users-tab` | 관리자 회원 현황 탭(회원 목록·제재 상태) |
| #16 | `feat/keep-completed-posts-visible` | 교환 완료 게시글 유지·배지, 중복 신청 차단 |
| #17 | `feat/compress-uploaded-images` | 업로드 이미지 클라이언트 자동 압축(Canvas, 최대 1200px JPEG) |
| #18 | `fix/post-application-count` | 게시글 카드 신청인 수 실제 DB 집계 연동(`GROUP BY` 배치) |
| #19 | `feat/reject-application` | 교환 신청 거절, 신청자 알림, 마이페이지 상태 배지 |
| #20 | `fix/mypage-mobile-layout` | 마이페이지 모바일 정렬·줄바꿈·폰트 위계 개선 |
| #21 | `fix/sync-author-profile-image` | 작성자 프로필 사진·닉네임 실시간 동기화(`findAllById` 배치) |

---

## 📌 참고 문서

- [운영정책 (신고 · 자동 제재)](docs/OPERATING_POLICY.md)
- [배포 가이드 (Vercel + Railway)](docs/DEPLOY_GUIDE.md)
- [이미지 외부 스토리지 전환 설계](docs/IMAGE_STORAGE_ARCHITECTURE.md)
