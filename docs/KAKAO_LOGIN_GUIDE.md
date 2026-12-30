# GOODS SWAP 카카오 로그인 설정 가이드 (초보자용)

> 대상: GOODS SWAP에 **"카카오로 3초 만에 시작하기"** 버튼을 처음 연결하는 운영자
> 소요 시간: 약 10~15분
> 준비물: 카카오 계정, Railway 백엔드 서비스(배포 가이드 [`DEPLOY_GUIDE.md`](DEPLOY_GUIDE.md) 완료 상태)

이 가이드를 따라 하면 `developers.kakao.com`에서 앱을 만들고, Railway 백엔드에 키를 넣어
실제 서비스에서 카카오 로그인/회원가입이 동작하게 됩니다.

> 🔐 **비밀 키는 절대 코드/깃허브에 올리지 마세요.** 이 저장소는 `KAKAO_REST_API_KEY`,
> `KAKAO_CLIENT_SECRET` 값을 환경변수(Railway Variables / 로컬 `.env`)로만 주입하도록
> 만들어져 있습니다. 코드에는 빈 기본값만 있습니다.

---

## 0. 전체 흐름 한눈에 보기

```
[사용자] "카카오로 3초 만에 시작하기" 클릭
   │
   ▼
카카오 로그인 페이지 (accounts.kakao.com) → 동의 후
   │  https://<프론트 주소>/auth/kakao/callback?code=...
   ▼
프론트 KakaoCallbackPage → POST /api/auth/kakao/login { code, redirectUri }
   │
   ▼
백엔드 KakaoAuthService
   1) code → 카카오 액세스 토큰 (kauth.kakao.com/oauth/token)
   2) 토큰 → 카카오 회원 정보 (kapi.kakao.com/v2/user/me)
   3) kakaoId로 기존 회원 로그인 / 없으면 자동 회원가입
   4) JWT 발급 → 프론트가 저장 후 홈으로 이동
```

- 프론트에서 필요한 환경변수는 **없습니다.** (카카오 키는 모두 백엔드에만 둡니다.)
- 백엔드에 키가 아직 없으면 프론트의 카카오 버튼을 눌렀을 때
  "카카오 로그인이 아직 준비 중이에요" 안내가 나오고, 기존 이메일 로그인/회원가입은 그대로 동작합니다.

---

## 1. 카카오 디벨로퍼스에서 앱 만들기

1. https://developers.kakao.com 에 접속해 **카카오 계정으로 로그인**합니다.
2. 상단 메뉴 **내 애플리케이션** → **애플리케이션 추가하기**를 누릅니다.
3. 아래처럼 입력하고 **저장**합니다.
   - **앱 이름**: `GOODS SWAP` (원하는 이름 가능)
   - **사업자명**: 본인 이름 또는 `GOODS SWAP` (개인이면 아무 값이나 가능)
4. 생성된 앱을 클릭해 들어갑니다.

### 1-1. REST API 키 복사

1. 왼쪽 메뉴 **앱 설정 → 요약 정보** (또는 **플랫폼 → 앱 키**)로 이동합니다.
2. **REST API 키**를 복사해 둡니다. (32자리 영문/숫자 조합)
   - ⚠️ JavaScript 키가 아니라 **REST API 키**입니다.
3. 이 값이 나중에 Railway의 `KAKAO_REST_API_KEY`가 됩니다.

---

## 2. 카카오 로그인 활성화 + 동의 항목 설정

1. 왼쪽 메뉴 **제품 설정 → 카카오 로그인**으로 이동합니다.
2. **활성화 상태**를 **ON**으로 바꿉니다. (사용 설정)
3. 같은 화면 아래 **Redirect URI** 영역에서 **Redirect URI 등록**을 누르고 아래 주소를 하나씩 추가합니다.

   | 환경 | 등록할 Redirect URI |
   | --- | --- |
   | 로컬 개발 | `http://localhost:5173/auth/kakao/callback` |
   | 배포(Vercel 예시) | `https://goods-swap.vercel.app/auth/kakao/callback` |

   - 실제 Vercel 주소가 다르면 그 주소로 바꿔서 등록하세요. **프로토콜(`https://`), 도메인, 경로, 끝에 `/` 유무까지 정확히** 같아야 합니다.
   - 커스텀 도메인을 연결했다면 `https://내도메인/auth/kakao/callback`도 함께 등록해 주세요.
   - 프론트는 현재 접속한 주소의 `origin + /auth/kakao/callback`을 Redirect URI로 사용합니다.

4. 왼쪽 메뉴 **제품 설정 → 카카오 로그인 → 동의 항목**에서 아래 항목을 설정합니다.
   - **닉네임**: 필수 동의 또는 선택 동의 (권장: 필수 동의) — 카카오 닉네임을 기본 닉네임으로 사용합니다.
   - **프로필 사진**: 선택 동의 — 있으면 프로필 사진을 채워 줍니다.
   - **카카오계정(이메일)**: 선택 동의 (없어도 가입 가능 — 이 경우 내부 식별용 이메일 `kakao_{kakaoId}@kakao.local`로 저장됩니다.)
   - 개인 개발자 앱은 비즈 앱 전환이 필요 없으며, 닉네임/프로필 사진은 바로 사용할 수 있습니다.

### 2-1. (선택) Client Secret 사용하기

보안을 조금 더 높이고 싶다면 **제품 설정 → 카카오 로그인 → 보안**에서
**Client Secret**을 생성(또는 **사용함**으로 변경)할 수 있습니다.

- 생성된 값을 복사해 Railway의 `KAKAO_CLIENT_SECRET`에 넣습니다.
- Client Secret을 **사용하지 않음**으로 두었다면 `KAKAO_CLIENT_SECRET`은 비워 두어도 됩니다. (코드는 값이 비어 있으면 아예 보내지 않습니다.)

---

## 3. Railway 백엔드에 환경변수 입력

1. https://railway.com 에서 GOODS SWAP 백엔드 서비스 → **Variables** 탭을 엽니다.
2. **+ New Variable** (또는 **Raw Editor**)로 아래 3개를 추가합니다.

   | 변수 | 값 | 필수 |
   | --- | --- | --- |
   | `KAKAO_REST_API_KEY` | 1-1에서 복사한 **REST API 키** | ✅ |
   | `KAKAO_CLIENT_SECRET` | 2-1에서 만든 Client Secret (사용하지 않으면 아예 넣지 않거나 빈 값) | ❌ |
   | `KAKAO_REDIRECT_URI` | `https://goods-swap.vercel.app/auth/kakao/callback` | ❌ (권장) |

   - `KAKAO_REDIRECT_URI`는 서버 기본 Redirect URI입니다. 프론트가 요청할 때 자기 주소의 콜백 경로를 함께 보내므로 보통 그 값이 우선 적용됩니다. 두 주소(로컬/배포)를 모두 2단계 Redirect URI에 등록해 두면 어느 환경에서도 잘 동작합니다.
   - `KAKAO_REST_API_KEY` 값에 공백이나 따옴표가 들어가지 않게 주의하세요.

3. 변수를 저장하면 Railway가 자동으로 백엔드를 재배포합니다. **Deployments** 탭에서 새 배포가 성공했는지 확인합니다.

### 3-1. 로컬 PC에서 테스트할 때

로컬 백엔드(`./mvnw spring-boot:run`)를 실행하기 전에 환경변수를 넣어 줍니다.

**Windows PowerShell**

```powershell
$env:KAKAO_REST_API_KEY = "복사한_REST_API_키"
$env:KAKAO_CLIENT_SECRET = "복사한_시크릿"   # 사용하는 경우에만
$env:KAKAO_REDIRECT_URI = "http://localhost:5173/auth/kakao/callback"
.\mvnw.cmd spring-boot:run
```

**macOS / Linux**

```bash
export KAKAO_REST_API_KEY="복사한_REST_API_키"
export KAKAO_CLIENT_SECRET="복사한_시크릿"   # 사용하는 경우에만
export KAKAO_REDIRECT_URI="http://localhost:5173/auth/kakao/callback"
./mvnw spring-boot:run
```

> `.env` 파일에 적어 두는 것도 좋지만, `.gitignore`에 의해 커밋되지 않는지 항상 확인하세요.

---

## 4. 동작 확인 체크리스트

- [ ] 백엔드 정상 기동 후 브라우저에서 `https://<Railway 주소>/api/auth/kakao/url` 을 엽니다.
  - `{"enabled":true,"authUrl":"https://kauth.kakao.com/oauth/authorize?..."}` 가 나오면 키가 정상 인식된 것입니다.
  - `{"enabled":false,"authUrl":"", ...}` 가 나오면 `KAKAO_REST_API_KEY`가 비었거나 재배포가 안 된 것입니다.
- [ ] 프론트 `/login` 화면 상단에 노란색 **"카카오로 3초 만에 시작하기"** 버튼이 보입니다.
- [ ] 버튼 클릭 → 카카오 동의 화면 → 동의 → `/auth/kakao/callback`을 거쳐 홈(`/`)으로 이동하고 로그인 상태가 됩니다.
- [ ] 마이페이지에서 카카오 닉네임/프로필 사진이 보입니다.
- [ ] 다시 로그아웃 후 같은 카카오 계정으로 로그인하면 **새 계정이 생기지 않고** 같은 계정으로 로그인됩니다.
- [ ] `/signup` 화면에서도 상단 카카오 버튼이 보이고, 아래 이메일 회원가입 폼과 약관 동의 체크박스는 그대로 동작합니다.
- [ ] (선택) 거래 완료 후 7일이 지난 채팅방의 메시지가 매일 새벽 3시(한국 시간)에 자동 삭제됩니다. 서버 로그에서 `거래 완료 7일 경과 채팅 자동 삭제 완료` 메시지로 확인할 수 있습니다.

---

## 5. 자주 겪는 문제와 해결

| 증상 | 원인 | 해결 |
| --- | --- | --- |
| 버튼에 "카카오 로그인이 아직 준비 중이에요" 안내 | Railway에 `KAKAO_REST_API_KEY`가 없거나 재배포 전 | Variables 확인 → 저장 후 재배포 → `/api/auth/kakao/url`에서 `enabled:true` 확인 |
| 카카오 화면에서 `KOE006` / `Redirect URI mismatch` | 카카오 개발자 콘솔에 등록한 Redirect URI와 실제 요청 주소가 다름 | 2단계에 `http://localhost:5173/auth/kakao/callback`, `https://goods-swap.vercel.app/auth/kakao/callback`을 **정확히** 등록. 주소 끝 `/` 유무·`http/https` 확인 |
| `KOE010` / `invalid_client` | Client Secret을 켜 두었는데 서버에 `KAKAO_CLIENT_SECRET`이 없거나 값이 틀림 | 콘솔 **보안**의 Client Secret 값을 Railway `KAKAO_CLIENT_SECRET`에 넣고 재배포(또는 콘솔에서 사용 안 함으로 변경) |
| `KOE205` / 동의 항목 오류 | 닉네임/프로필 사진 동의 항목이 설정되지 않음 | 2단계 **동의 항목**에서 닉네임·프로필 사진 설정 |
| 콜백 페이지에서 "인가 코드가 만료되었거나 올바르지 않습니다" | 인가 코드는 1회용이라 새로고침/뒤로가기로 다시 보낸 경우 | `/login`으로 돌아가 버튼을 다시 눌러 처음부터 로그인 |
| 로그인 후 홈이 아니라 오류 페이지 | 백엔드 CORS 미설정 또는 백엔드 오류 | Railway 로그 확인, `ALLOWED_ORIGINS`에 프론트 주소가 정확히 들어 있는지 확인([`DEPLOY_GUIDE.md`](DEPLOY_GUIDE.md) 3장) |
| 이메일을 못 받아 가입했는데 이메일이 이상함 | 카카오 이메일 동의를 받지 못한 경우 내부 식별용 `kakao_{kakaoId}@kakao.local` 사용 | 정상 동작입니다. 로그인은 카카오 계정(`kakaoId`) 기준이라 문제없습니다. |
| 카카오 계정 이메일과 같은 이메일로 이미 가입된 로컬 계정이 있음 | 자동 통합하지 않음(계정 탈취 방지) | 기존 이메일 계정으로 로그인하거나, 카카오 계정은 별도 내부 이메일로 생성됩니다. 필요하면 관리자가 DB에서 정리하세요. |

---

## 6. 참고: 백엔드 설정 위치

- `backend/src/main/resources/application.properties`
  ```properties
  kakao.rest-api-key=${KAKAO_REST_API_KEY:}
  kakao.client-secret=${KAKAO_CLIENT_SECRET:}
  kakao.redirect-uri=${KAKAO_REDIRECT_URI:http://localhost:5173/auth/kakao/callback}
  ```
- 관련 코드
  - `backend/.../service/KakaoAuthService.java` — 인가 URL 생성, 토큰 교환, 사용자 정보 조회, 로그인/자동 가입
  - `backend/.../controller/KakaoAuthController.java` — `GET /api/auth/kakao/url`, `POST /api/auth/kakao/login`
  - `backend/.../service/ChatCleanupScheduler.java` — 거래 완료 7일 경과 채팅 메시지 자동 삭제 (매일 03:00 KST)
  - `frontend/src/page/KakaoCallbackPage.tsx` — `/auth/kakao/callback` 처리
  - `frontend/src/components/KakaoLoginButton.tsx` — 로그인/회원가입 화면 상단 카카오 버튼
