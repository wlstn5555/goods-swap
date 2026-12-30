# GOODS SWAP 🎁

> 치이카와 · 아이돌 · 애니 · 쿠지 굿즈를 안전하게 교환하는 웹 플랫폼

**GOODS SWAP**은 가지고 있는 굿즈와 원하는 굿즈를 1:1로 맞교환할 수 있는 풀스택 웹 서비스입니다.
단순한 게시판을 넘어 **교환 신청 권한 분리**, **신고 누적 자동 제재**, **관리자 대시보드**, **운송장 공유·거래 완료·후기/신뢰 배지**, **관심 키워드 알림**까지 실제 운영에 필요한 흐름을 end-to-end로 구현했습니다.

- 저장소: [`wlstn5555/goods-swap`](https://github.com/wlstn5555/goods-swap)
- 구성: `frontend/` (React + TypeScript + Vite) · `backend/` (Java 21 + Spring Boot) · `docs/` (운영정책 문서)

---

## ✨ 주요 기능

### 1. 회원 · 인증 (JWT)
- 회원가입 / 로그인 / 로그아웃, BCrypt 비밀번호 해시
- JWT Bearer 토큰 기반 인증 (`JwtAuthenticationFilter`)
- 마이페이지: 프로필 사진·닉네임 수정, 찜한 게시글, 작성한 게시글, 신청한 교환, 회원탈퇴
- 로그인·내 정보 응답에 `role`(`USER` / `ADMIN`) 포함

### 2. 굿즈 교환 게시글
- 카테고리(치이카와 · 아이돌 · 쿠지 · 애니)별 게시글 조회, 검색, 상세 조회
- 이미지·상태·교환 희망 굿즈·거래 방식·지역 정보 등록/수정/삭제
- 숨김(`hidden`)·삭제(`deleted`) 게시글은 목록에서 제외하고 상세 화면 상단에 처리 안내 배너 표시

### 3. 교환 신청 권한 분리 및 자동 매칭 (PR #1)
- 게시글별 신청 개수는 **비로그인 공개 API**(`GET /api/applications/post/{postId}/count`)로 분리
- 신청 목록은 **게시글 작성자만** 조회(POST 작성자 검증), 내가 신청한 목록은 `GET /api/applications/my`로 분리
- 본인 글 신청 차단, 중복 신청 차단, 숨김·삭제 게시글 신청 차단, 정지·영구정지 계정 신청 차단
- 작성자가 신청을 수락하면 **나머지 신청은 자동 거절**
- `TradeApplicationController` 오류 응답을 `401` / `403` / `404` / `409` / `400` + `{"message": ...}` JSON으로 일관화

### 4. 신고 · 자동 제재 · 운영정책 (PR #2)
- 게시글 신고 접수: 본인 글 신고 불가(`403`), 중복 신고 불가(`409`), 사유 필수(`400`)
- **신고 3건 누적 → `hidden` + `report_hidden` 알림**
- **신고 5건 누적 → `deleted` + 위반 횟수 +1 + `report_deleted` 알림**
- **삭제 누적 위반 3회 → 7일 정지(`suspended`) + `account_suspended` 알림**
- **삭제 누적 위반 5회 → 영구 정지(`banned`) + `account_banned` 알림**
- 알림은 DB(`user_notifications`) 저장 + 앱 내 알림 화면에서 읽음 처리
- 운영정책 문서화: [`docs/OPERATING_POLICY.md`](docs/OPERATING_POLICY.md)

### 5. 교환터 · 운송장 공유 · 거래 완료 · 후기/신뢰 배지 (PR #3)
- `{닉네임}님의 교환터` (`/shop/:userId`): 공개 프로필, 등록 굿즈, 후기 목록, 평균 별점, 교환 완료 횟수
- 신뢰 배지: `새싹 교환러` → `안심 교환러` → `단골 교환러` → `베스트 교환러`
- 교환 매칭 후 **운송장 번호 공유**, **거래 완료** 처리, 상대방 **후기 작성(별점 + 내용)**

### 6. 관심 키워드 알림 (PR #4)
- 최대 10개까지 관심 키워드 등록(2~20자, 중복 불가)
- 새 게시글이 등록되면 키워드가 일치하는 회원에게 자동 알림 발송

### 7. 관리자 대시보드 (PR #5)
- `ADMIN` 역할 전용 `/admin` 페이지 (마이페이지의 `🛡️ 관리자 대시보드` 버튼으로 진입)
- 요약 카드: 신고 접수 게시글 수 / 임시 숨김 / 강제 삭제 / 제재 회원 수
- 상태 탭 필터: `전체` | `숨김` | `삭제` | `활성`
- 게시글 카드: 제목, 작성자(교환터 링크), 상태 배지, 누적 신고 수, 신고 상세 사유·상세·시각, 작성자 계정 상태·위반 횟수
- 액션: **게시글 복구**, **강제 삭제(사유 입력)**, **계정 제한 해제** — 각 처리 시 작성자에게 DB 알림 발송
- 관리자 API (`/api/admin`): `GET /me/check`, `GET /reports`, `PUT /posts/{postId}/restore`, `PUT /posts/{postId}/delete`, `PUT /users/{userId}/unlock`
- 프론트엔드 `utils/adminApi.ts`, `page/AdminPage.tsx` + `App.tsx` 라우트 추가

### 8. 1:1 문의 · 관리자 문의 처리 (PR #14)
- 비로그인도 작성 가능한 `/inquiry` 1:1 문의 폼: 문의 유형(`아이디 찾기` / `비밀번호 분실` / `신고/제재` / `기타`), 답변받을 연락처, 기억나는 닉네임·아이디(선택), 문의 내용
- 공개 API: `POST /api/inquiries` (`permitAll`, 토큰이 있으면 `userId` 함께 저장) — 연락처 200자·닉네임 100자·내용 2000자 제한
- 아이디 · 비밀번호 찾기 안내(`AccountRecoveryGuide`)에서 운영자 이메일을 제거하고 **1:1 문의 남기기**(`/inquiry`) 버튼으로 연결
- 관리자 대시보드 `/admin`에 **💌 1:1 문의** 탭 추가: 유형·상태(`접수` / `처리 완료`)·연락처·닉네임·내용·접수/처리 시각 표시, **처리 완료** 버튼
- 관리자 API: `GET /api/admin/inquiries`, `PATCH /api/admin/inquiries/{id}/resolve` (이미 `DONE`이면 그대로 200)

### 9. 관리자 회원 현황 (PR #15)
- 관리자 대시보드 `/admin`에 **👥 회원 현황** 탭 추가: 최신 가입순 회원 목록
- 요약 카드: 전체 회원 / 관리자(`ADMIN`) / 정지·영구 정지(제재 중)
- 닉네임·아이디 검색(프론트 필터링), 회원 카드: 닉네임, 아이디(없으면 기존 이메일), 권한 배지(`ADMIN` / `USER`), 가입일, 상태 배지(`정상` / `기간 정지` / `영구 정지`), 위반 횟수, 정지 해제 예정
- 관리자 API: `GET /api/admin/users` (관리자 전용, 기존 `verifyAdmin` 재사용)
- 보안: 비밀번호 해시, 오픈채팅 링크, 생년월일, 내부 placeholder 이메일(`id_*@id.goodsswap`)은 응답에 포함하지 않음

### 10. 교환 완료 게시글 유지 · 교환 완료 배지 (PR #16)
- 교환이 완료된 게시글(`trade_matches.status = "completed"`)은 작성자가 직접 삭제하거나 신고로 숨김·삭제 처리되지 않는 한 홈·카테고리·상세·교환터 목록에 계속 노출
- 게시글 응답에 `tradeCompleted`(boolean) 파생 값 추가: 전체/카테고리/회원별/교환터 목록은 한 번의 매칭 조회로, 상세는 단건 조회로 채움 (게시글 운영 상태 `status`는 `active` 유지)
- 홈·카테고리·교환터·마이페이지 게시글 카드에 **`교환 완료`** 배지 표시, 상세 페이지 상단에 `교환 완료된 게시글` 안내 및 새 교환 신청 비활성화(작성자 `게시글 삭제` 버튼은 유지)
- 이미 교환이 완료된 게시글에 새 교환 신청 시 `409 Conflict` (`이미 교환이 완료된 게시글입니다.`)

### 11. 게시글 카드 실제 신청인 수 DB 연동 (PR #18)
- 게시글 응답에 `applicationCount`(int) 파생 값 추가: `trade_applications`에 실제로 저장된 신청 건수를 공개 count API(`GET /api/applications/post/{postId}/count`)와 **동일한 기준**(신청 상태와 무관한 전체 신청 행 수)으로 집계
- 목록 조회(전체·카테고리·회원별·교환터)는 `GROUP BY` 집계 쿼리 한 번으로 채워 N+1 없이 처리, 상세 조회는 `countByPostId`로 단건 집계, 새 글은 `0`
- 홈·카테고리·교환터·마이페이지 게시글 카드의 `신청 N명` 표시를 브라우저 `localStorage` 대신 서버가 내려준 `applicationCount`로 변경 (기존 `localStorage` 카운트는 다른 사용자의 신청이 보이지 않아 부정확했음)
- 교환터(`UserShopPage`)·마이페이지(`MyPage`) 게시글 카드에도 `👥 신청 N명` 표시 추가, 상세 페이지는 응답의 `applicationCount`를 우선 사용하고 없을 때만 공개 count API 호출

### 12. 교환 신청 거절 기능 (PR #19)
- 게시글 작성자가 들어온 교환 신청을 개별 `거절`할 수 있음: `PUT /api/applications/post/{postId}/{applicationId}/reject` (수락 API와 동일한 경로·메서드 패턴)
- 게시글 작성자만 거절 가능(그 외 `403`), `pending` 상태만 거절 가능(이미 `accepted`/`rejected`면 `409 Conflict`, `이미 처리된 신청입니다.`)
- 거절 시 신청자에게 `application_rejected` 알림 1건 생성 (`교환 신청이 거절되었어요.`, 게시글 제목 포함, `/product/{postId}` 링크). 알림 저장 실패는 거절 처리에 영향을 주지 않음
- `ManageApplicationsPage`: 대기 중인 신청 카드에 `거절` 버튼(확인 후 호출·목록 새로고침), 거절된 신청은 `거절됨` 배지로 표시하고 버튼 숨김
- `MyPage`: 내가 신청한 교환 내역을 서버(`GET /api/applications/my`)에서 불러오고 `pending`·`accepted`·`rejected` 상태를 `교환 신청`·`수락됨`·`거절됨` 배지로 표시

---

## 🧱 기술 스택

| 구분 | 기술 |
| --- | --- |
| **Frontend** | React 19 · TypeScript · Vite · Tailwind CSS 4 · React Router 7 · Firebase(푸시) |
| **Backend** | Java 21 · Spring Boot · Spring Security · Spring Data JPA · JWT (jjwt 0.12.6) · BCrypt |
| **Database** | PostgreSQL 18 (`goods_swap` DB, Hibernate `ddl-auto=update`) |
| **Test** | JUnit 5 (JUnit Jupiter) · Mockito (`@ExtendWith(MockitoExtension.class)`) |
| **Docs / Tools** | Markdown 운영정책 · Git / GitHub PR 워크플로 · Maven Wrapper · npm |

---

## 📁 프로젝트 구조

```
goods-swap/
├── backend/
│   ├── pom.xml
│   └── src/
│       ├── main/java/goods_swap_backend/
│       │   ├── config/       SecurityConfig, WebConfig
│       │   ├── controller/   User, TradePost, TradeApplication, TradeMatch,
│       │   │                 TradeReview, Shop, Report, KeywordAlert, Admin
│       │   ├── entity/       User, TradePost, TradeApplication, TradeMatch,
│       │   │                 TradeReview, Report, KeywordAlert, UserNotification
│       │   ├── repository/   JPA Repository 인터페이스
│       │   ├── security/     JwtAuthenticationFilter
│       │   └── service/      User, TradePost, TradeApplication, TradeMatch,
│       │                     TradeReview, Shop, Report, KeywordAlert, Jwt, Admin
│       ├── main/resources/application.properties
│       └── test/java/goods_swap_backend/
│           ├── BackendApplicationTests.java
│           └── service/
│               ├── TradeApplicationServiceTest.java
│               └── ReportServiceTest.java
├── frontend/
│   └── src/
│       ├── page/             Home, Category, ProductDetail, CreateTradePost,
│       │                     ManageApplications, Chat, Chats, Login, Signup,
│       │                     MyPage, Notifications, UserShopPage, AdminPage ...
│       ├── components/       Header, BottomNav
│       └── utils/            authStorage, applicationApi, reportApi, shopApi,
│                             keywordApi, matchApi, tradePostApi, adminApi ...
├── docs/OPERATING_POLICY.md
└── README.md
```

---

## 🧪 테스트

핵심 비즈니스 로직은 외부 의존성 없이 **JUnit 5 + Mockito** 단위 테스트로 검증합니다.

### `TradeApplicationServiceTest`
| 테스트 | 검증 내용 |
| --- | --- |
| 본인 글 신청 차단 | 작성자 본인의 게시글에 신청 시 예외, 저장 호출 없음 |
| 중복 신청 차단 | 이미 신청한 게시글에 재신청 시 예외 |
| 비작성자 신청 목록 조회 차단 | 작성자가 아닌 사용자가 신청 목록 조회 시 예외 |
| 신청 수락 시 나머지 자동 거절 | 선택한 신청은 `accepted`, 나머지는 `rejected` |
| 교환 완료 글 신청 차단 | 매칭이 `completed`인 게시글에 신청 시 `이미 교환이 완료된 게시글입니다.` 예외 |
| 작성자 거절 성공 | `pending` 신청을 거절하면 `rejected`로 바뀌고 신청자에게 `application_rejected` 알림 1건 저장 |
| 수락된 신청 거절 차단 | `accepted` 신청 거절 시 `이미 처리된 신청입니다.` 예외, 알림 저장 없음 |
| 이미 거절된 신청 거절 차단 | `rejected` 신청 재거절 시 `이미 처리된 신청입니다.` 예외, 알림 저장 없음 |
| 비작성자 거절 차단 | 게시글 작성자가 아닌 사용자가 거절 시 예외 |
| 알림 실패 시 거절 유지 | 알림 저장 예외에도 신청 상태는 `rejected` |

### `TradePostServiceTest`
| 테스트 | 검증 내용 |
| --- | --- |
| 전체/카테고리/회원별 목록 | 교환 완료 게시글은 포함하고 `hidden`·`deleted`만 제외, `tradeCompleted`·`applicationCount` 채움 |
| 상세 조회 | 교환 완료 게시글도 정상 조회(`tradeCompleted = true`, `status = active` 유지), `applicationCount`를 `countByPostId`로 채움 |
| 새 게시글 | `createPost`는 `applicationCount = 0`으로 시작 |
| 작성자 삭제 | 교환 완료 게시글도 작성자가 직접 삭제 가능 |

### `TradeApplicationCountServiceTest`
| 테스트 | 검증 내용 |
| --- | --- |
| 목록 배치 집계 | 게시글 목록의 신청 건수를 한 번의 `GROUP BY` 조회로 채우고, 신청이 없는 글은 0 (`countByPostId` 미호출) |
| 단건 집계 | 상세 조회는 공개 count API와 같은 `countByPostId` 기준으로 집계 |
| 빈 목록 | 빈 목록은 조회하지 않음 |

### `TradeMatchServiceTest`
| 테스트 | 검증 내용 |
| --- | --- |
| 거래 완료 처리 | 매칭만 `completed`로 바꾸고 게시글은 삭제·숨김 없이 `active` 유지 |

### `ShopServiceTest`
| 테스트 | 검증 내용 |
| --- | --- |
| 교환터 목록 | 교환 완료 게시글은 계속 노출, 숨김·삭제 게시글만 제외, `applicationCount` 채움 |

### `ReportServiceTest`
| 테스트 | 검증 내용 |
| --- | --- |
| 본인 글 신고 차단 | 자신의 게시글 신고 시 예외 |
| 중복 신고 차단 | 같은 게시글 재신고 시 예외 |
| 3건 누적 → 숨김 | `status = hidden`, `report_hidden` 알림 생성 |
| 5건 누적 → 삭제 | `status = deleted`, `violationCount +1`, `report_deleted` 알림 생성 |
| 위반 3회 → 7일 정지 | `accountStatus = suspended`, `suspendedUntil` 설정, `account_suspended` 알림 |
| 위반 5회 → 영구 정지 | `accountStatus = banned`, `account_banned` 알림 |

실행 방법 (프로젝트 루트 기준):

```powershell
cd backend
.\mvnw.cmd test
```

---

## 🚀 로컬 실행 방법 (Windows PowerShell 기준)

### 1. 환경변수 설정

민감 정보는 `application.properties`에 직접 쓰지 않고 환경변수로 분리합니다.

```powershell
# PowerShell 현재 세션에 환경변수 설정 예시
$env:DB_PASSWORD = "postgres-비밀번호"
$env:JWT_SECRET  = "32바이트-이상의-충분히-긴-임의의-문자열-예시-0123456789"
```

> `JWT_SECRET`은 HS256 서명 키로 사용되므로 **32바이트(256bit) 이상**이어야 합니다.
> 영구 적용이 필요하면 시스템 환경변수(`setx DB_PASSWORD "..."`)로 등록하세요.

### 2. PostgreSQL 준비
- PostgreSQL 18 설치 후 `goods_swap` 데이터베이스를 생성합니다.
- `application.properties`의 `spring.jpa.hibernate.ddl-auto=update` 설정으로 테이블이 자동 생성됩니다.

### 3. 백엔드 실행

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

- 기본 포트: `http://localhost:8080`
- CORS 허용 origin: `http://localhost:5173`

### 4. 프론트엔드 실행

```powershell
cd frontend
npm install
npm run dev
```

- 접속 주소: `http://localhost:5173`

> **Windows PowerShell 팁**: 실행 정책 때문에 `npm.ps1`이 차단된다면 `npm.cmd`를 사용하세요.
>
> ```powershell
> npm.cmd install
> npm.cmd run dev
> ```

---

## 🛡️ 관리자 계정 설정

관리자 대시보드는 `users.role = 'ADMIN'`인 계정만 접근할 수 있습니다.
회원가입 후 아래 SQL 한 줄로 관리자 권한을 부여하세요.

```sql
UPDATE users SET role = 'ADMIN' WHERE email = 'you@example.com';
```

- 기존 DB의 `role` 값이 `NULL`이어도 서버는 `effectiveRole()`로 `USER`로 안전하게 처리합니다(null-safe).
- 관리자 권한을 다시 되돌리려면:

```sql
UPDATE users SET role = 'USER' WHERE email = 'you@example.com';
```

### 관리자 페이지 PC 테스트 체크리스트
1. 일반 계정으로 `/admin` 접속 → `🔒 관리자 권한이 필요해요` 안내 + 홈 이동 버튼 확인
2. 관리자 계정으로 로그인 → 마이페이지에 `🛡️ 관리자 대시보드` 버튼 노출 확인
3. `/admin` 진입 → 요약 카드·탭 필터(전체/숨김/삭제/활성)·게시글 카드 표시 확인
4. 일반 계정으로 게시글 신고 3건 누적 → `숨김` 탭에 노출 → **게시글 복구** → `활성`으로 복귀 + 작성자 알림 확인
5. 신고 5건 누적 게시글 → **강제 삭제**에 사유 입력 후 확인 → `삭제` 상태, 작성자 위반 횟수 +1, 알림 확인
6. 위반 3회 이상 계정(정지/영구정지) → **계정 제한 해제** → 계정 상태 `정상` 복귀 + 알림 확인
7. `/admin` → **👥 회원 현황** 탭 → 최신 가입순 회원 목록·요약 카드·검색·상태 배지 확인, 응답에 비밀번호·오픈채팅 링크·생년월일·placeholder 이메일이 없는지 확인
8. 새로고침 후에도 권한·상태가 유지되는지 확인

---

## 🔧 트러블슈팅

실제 개발·운영 중 겪고 해결한 사례를 기록합니다.

### 1. 신청자(비작성자)의 작성자 전용 신청 목록 API 호출로 인한 권한 오류
- **문제**: 상세 화면에서 "신청 N건"을 표시하려고 작성자 전용 신청 목록 API(`GET /api/applications/post/{postId}`)를 호출했는데,
  신청자(비작성자)나 비로그인 사용자가 호출하면 `403`/`401` 오류가 발생해 화면이 깨졌습니다.
- **원인**: 화면에 필요한 "신청 개수"와 작성자만 볼 수 있는 "신청 목록"이 하나의 API에 섞여 있었고,
  내가 신청한 내역까지 같은 엔드포인트로 처리하고 있었습니다.
- **해결**:
  - 신청 개수 전용 **공개 API** `GET /api/applications/post/{postId}/count` 분리 (`SecurityConfig`에서 `permitAll`)
  - 내가 신청한 목록 전용 API `GET /api/applications/my` 분리
  - 신청 목록 조회는 게시글 작성자만 가능하도록 서버 검증 강화 + 오류 상태코드를 `401/403/404/409/400` + `{"message"}` JSON으로 통일
- **결과**: 비로그인·신청자도 상세 화면이 정상 동작하고, 권한 없는 사용자는 명확한 `403` 안내를 받습니다.

### 2. 환경변수 분리와 PowerShell `npm.ps1` 실행 정책 오류
- **문제**:
  - `DB_PASSWORD`, `JWT_SECRET` 같은 민감 정보가 설정 파일에 노출될 위험이 있었습니다.
  - Windows PowerShell에서 `npm install` 실행 시 `이 시스템에서 스크립트 실행이 금지되어 있으므로 npm.ps1을 로드할 수 없습니다` 오류가 발생했습니다.
- **원인**: Spring 설정에 환경변수 플레이스홀더가 없었고, PowerShell 기본 실행 정책(`Restricted`)이 `npm.ps1` 스크립트를 차단했습니다.
- **해결**:
  - `application.properties`에서 `spring.datasource.password=${DB_PASSWORD}`, `jwt.secret=${JWT_SECRET}`로 환경변수 분리
  - PowerShell에서는 `npm.cmd install` / `npm.cmd run dev`로 실행(또는 `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`)
  - `.gitignore`에 `.env`, `.env.*`를 추가해 비밀값 커밋 방지
- **결과**: 비밀값이 저장소에 남지 않고, PowerShell 환경에서도 빌드·실행이 정상 동작합니다.

---

## 📜 PR 히스토리

| PR | 브랜치 | 내용 |
| --- | --- | --- |
| #1 | `fix/application-permissions-and-count` | 교환 신청 권한 분리, 공개 count API |
| #2 | `feat/report-and-moderation` | 신고 접수, 단계별 자동 제재, 운영정책 문서, DB 알림 |
| #3 | `feat/trade-completion-reviews-shop` | 교환터 페이지, 운송장 공유, 거래 완료, 후기·신뢰 배지 |
| #4 | `feat/keyword-alerts` | 관심 키워드 등록·삭제, 새 게시글 매칭 알림 |
| #5 | `feat/admin-readme-tests` | 관리자 대시보드, 오류 상태코드 일관화, 단위 테스트, README |

---

## 📌 참고 문서

- [운영정책 (신고 · 자동 제재)](docs/OPERATING_POLICY.md)
- [배포 가이드 (Vercel + Railway)](docs/DEPLOY_GUIDE.md)
