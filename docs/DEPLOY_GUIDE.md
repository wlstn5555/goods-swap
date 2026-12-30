# GOODS SWAP 배포 가이드 (Vercel + Railway)

> 대상: GOODS SWAP을 처음 배포하는 운영자
> 구성: **프론트엔드(React + Vite) → Vercel** / **백엔드(Spring Boot) + PostgreSQL → Railway**
> 이 가이드만 따라 하면 무료 1:1 굿즈 교환 서비스를 실제 인터넷 주소로 열 수 있습니다.

---

## 0. 전체 구조 한눈에 보기

```
[사용자 브라우저]
      │  https://goods-swap.vercel.app  (Vercel · frontend/)
      ▼
[프론트엔드 React SPA]  ── API 요청(VITE_API_BASE_URL) ──▶  [백엔드 Spring Boot]  ──▶  [PostgreSQL]
                                                        (Railway · backend/)        (Railway Database)
```

배포 순서는 **① Railway(DB + 백엔드) → ② Vercel(프론트) → ③ CORS 주소 연결** 순서입니다.
프론트가 배포되어야 Vercel 주소가 나오고, 그 주소를 백엔드의 `ALLOWED_ORIGINS`에 넣어야 브라우저에서 API 호출이 통과합니다.

### 사전 준비

| 준비물 | 설명 |
| --- | --- |
| GitHub 계정 | `wlstn5555/goods-swap` 저장소에 접근 가능해야 합니다. |
| Railway 계정 | https://railway.com — GitHub 계정으로 로그인하면 편합니다. |
| Vercel 계정 | https://vercel.com — GitHub 계정으로 로그인하면 편합니다. |
| 실제 문의 이메일 | 이용약관·개인정보처리방침·푸터에 노출할 운영자 이메일 (기본값 `support@example.com`은 placeholder입니다). |

> 무료 체험/크레딧 제공 여부와 요금 정책은 각 서비스 화면에서 확인하세요.

---

## 1. Railway — PostgreSQL + 백엔드 배포

### 1-1. 프로젝트 만들고 PostgreSQL 추가

1. Railway 로그인 → **New Project** → **Empty Project** (또는 **Deploy from GitHub repo**)로 새 프로젝트를 만듭니다.
2. 프로젝트 화면에서 **+ New** → **Database** → **Add PostgreSQL**을 선택합니다.
3. 생성된 **Postgres** 서비스를 클릭 → **Variables** 탭에서 아래 값들을 확인할 수 있습니다.
   - `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD`
   - 이 값들은 다음 단계에서 백엔드 서비스의 환경변수에 그대로 연결합니다.

### 1-2. 백엔드 서비스 추가 (Dockerfile 자동 빌드)

1. 같은 프로젝트에서 **+ New** → **GitHub Repo** → `wlstn5555/goods-swap` 저장소를 선택합니다.
2. 새로 만든 백엔드 서비스를 클릭 → **Settings** 탭:
   - **Root Directory**: `backend`
   - **Build**: 저장소의 `backend/Dockerfile`을 자동으로 사용합니다 (별도 설정이 없다면 Dockerfile 빌드).
   - **Watch Paths**가 필요하면 `backend/**`로 두면 프론트만 수정했을 때 불필요한 재배포를 막을 수 있습니다.
3. **Networking** 탭 → **Generate Domain**을 눌러 백엔드 주소를 만듭니다.
   - 예: `https://goods-swap-backend-production.up.railway.app`
   - 이 주소를 메모해 두세요. 3단계(Vercel)에서 `VITE_API_BASE_URL`로 사용합니다.
   - Railway가 서비스 포트를 `PORT` 환경변수로 주입하며, 백엔드는 `server.port=${PORT:8080}` 설정으로 그 포트를 그대로 사용합니다. **`PORT`는 따로 설정하지 않아도 됩니다.**

### 1-3. 백엔드 환경변수 입력 (Variables 탭)

백엔드 서비스 → **Variables** → **Raw Editor**에 아래를 붙여 넣고 값을 채웁니다.
Railway의 `${{Postgres.변수명}}` 문법을 쓰면 Postgres 서비스 값이 자동으로 연결됩니다.

```env
SPRING_DATASOURCE_URL=jdbc:postgresql://${{Postgres.PGHOST}}:${{Postgres.PGPORT}}/${{Postgres.PGDATABASE}}
SPRING_DATASOURCE_USERNAME=${{Postgres.PGUSER}}
DB_PASSWORD=${{Postgres.PGPASSWORD}}
JWT_SECRET=여기에_32바이트_이상의_충분히_긴_임의의_문자열을_입력하세요_0123456789
ALLOWED_ORIGINS=https://goods-swap.vercel.app
JPA_DDL_AUTO=update
```

| 변수 | 필수 | 설명 |
| --- | --- | --- |
| `SPRING_DATASOURCE_URL` | ✅ | PostgreSQL JDBC 주소. `jdbc:postgresql://호스트:포트/DB명` 형식입니다. (`postgres://...` 형식을 그대로 넣으면 안 됩니다.) |
| `SPRING_DATASOURCE_USERNAME` | ✅ | DB 사용자명 (Postgres 서비스의 `PGUSER`). |
| `DB_PASSWORD` | ✅ | DB 비밀번호 (Postgres 서비스의 `PGPASSWORD`). |
| `JWT_SECRET` | ✅ | 로그인 토큰 서명 키. **32바이트(256bit) 이상**이어야 합니다. |
| `ALLOWED_ORIGINS` | ✅ | 브라우저에서 API를 호출할 수 있는 프론트 주소. 콤마로 여러 개 가능 (`https://a.vercel.app,http://localhost:5173`). **끝에 `/`를 붙이지 마세요.** 2단계에서 Vercel 주소가 나오면 그 주소로 맞춥니다. |
| `JPA_DDL_AUTO` | 권장 | 로컬 기본값은 `update`. **첫 배포는 `update`**로 두어 테이블을 자동 생성하고, 안정화 후 `validate`로 바꿔 데이터 변경을 막는 것을 권장합니다. |
| `PORT` | ❌ | Railway가 자동 주입. 따로 넣지 않아도 됩니다(없으면 8080). |

> ⚠️ `${{Postgres.PGHOST}}` 문법이 헷갈리면, Postgres 서비스의 **Variables** 탭에 있는 실제 `PGHOST`/`PGPORT`/`PGDATABASE`/`PGUSER`/`PGPASSWORD` 값을 복사해서
> `SPRING_DATASOURCE_URL=jdbc:postgresql://실제호스트:실제포트/실제DB명` 처럼 직접 적어도 동일하게 동작합니다.

### 1-4. 배포 확인

1. **Deployments** 탭에서 빌드/배포가 성공했는지 확인합니다 (Dockerfile 빌드에 몇 분 정도 걸립니다).
2. 브라우저에서 `https://<Railway 백엔드 주소>/api/posts` 를 엽니다.
   - `[]` 또는 게시글 JSON 목록이 나오면 DB 연결과 서버 기동이 정상입니다.
   - 502/오류가 나면 **Deploy Logs**에서 DB 연결 오류(`SPRING_DATASOURCE_URL`, `DB_PASSWORD`)나 `JWT_SECRET` 누락 여부를 확인하세요.

---

## 2. Vercel — 프론트엔드 배포

1. https://vercel.com 로그인 → **Add New…** → **Project** → `wlstn5555/goods-swap` 저장소를 Import 합니다.
2. **Configure Project** 화면에서:
   - **Root Directory**: `frontend` (옆의 **Edit**을 눌러 선택)
   - **Framework Preset**: `Vite` (자동 감지됨)
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Environment Variables**:
     | 이름 | 값 |
     | --- | --- |
     | `VITE_API_BASE_URL` | 1단계에서 만든 Railway 백엔드 주소 (예: `https://goods-swap-backend-production.up.railway.app`, 끝에 `/` 없이) |
     | `VITE_CONTACT_EMAIL` | 실제 운영자 문의 이메일 (예: `jindu@example.com`) |
3. **Deploy**를 누르고 완료되면 `https://goods-swap.vercel.app` 형태의 주소가 발급됩니다. (프로젝트 이름을 바꾸면 주소도 달라집니다.)
4. SPA 새로고침 404 방지: 저장소에 포함된 `frontend/vercel.json`의 rewrites 설정(`/(.*)` → `/index.html`)이 자동 적용되므로 `/terms`, `/privacy`, `/product/1` 같은 주소를 새로고침해도 정상 열립니다. **Vercel 프로젝트의 Root Directory를 `frontend`로 지정해야 이 파일이 적용됩니다.**

---

## 3. 프론트 ↔ 백엔드 연결 (CORS)

1. Vercel에서 발급받은 주소(예: `https://goods-swap.vercel.app`)를 확인합니다.
2. Railway → 백엔드 서비스 → **Variables** → `ALLOWED_ORIGINS`를 아래처럼 설정합니다.

   ```env
   ALLOWED_ORIGINS=https://goods-swap.vercel.app
   ```

   - 로컬 개발용 주소도 함께 허용하려면 콤마로 추가합니다:

     ```env
     ALLOWED_ORIGINS=https://goods-swap.vercel.app,http://localhost:5173
     ```

   - Vercel **미리보기(preview) 배포** 주소(`https://goods-swap-xxxx.vercel.app`)에서도 테스트하고 싶다면 그 주소도 콤마로 추가하세요.
   - 주소는 **스킴(`https://`) 포함, 끝에 `/` 없이** 정확히 적어야 합니다. 주소가 하나라도 다르면 브라우저에 CORS 오류가 납니다.
3. Railway 백엔드는 변수를 저장하면 자동으로 재배포됩니다. **Deployments**에서 새 배포가 성공했는지 확인하세요.
4. Vercel 프론트에서:
   - 회원가입 → 로그인 → 게시글 목록이 뜨는지 확인합니다.
   - 브라우저 개발자도구(F12) → Network 탭에서 `/api/...` 요청이 `https://<Railway 주소>`로 나가고 200/201 응답을 받는지 확인합니다.

### 3-1. (선택) 커스텀 도메인을 연결한 경우

Vercel에 도메인을 연결했다면 `ALLOWED_ORIGINS`에 그 도메인을 추가하고, Vercel의 `VITE_API_BASE_URL`은 그대로 Railway 주소를 유지합니다. 변경 후에는 Vercel에서 **Redeploy**를 해야 환경변수가 반영됩니다.

---

## 4. 환경변수 한 눈에 보기

### 백엔드 (Railway · Variables)

| 변수 | 예시 값 | 설명 |
| --- | --- | --- |
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://host:5432/railway` | PostgreSQL JDBC 주소 |
| `SPRING_DATASOURCE_USERNAME` | `postgres` | DB 사용자명 |
| `DB_PASSWORD` | `********` | DB 비밀번호 |
| `JWT_SECRET` | 32바이트 이상 임의 문자열 | JWT 서명 키 (필수) |
| `ALLOWED_ORIGINS` | `https://goods-swap.vercel.app` | CORS 허용 origin (콤마 구분) |
| `JPA_DDL_AUTO` | `update` → `validate` | Hibernate 스키마 전략 |
| `PORT` | 자동 주입 | 서버 포트 (기본 8080) |

### 프론트엔드 (Vercel · Environment Variables)

| 변수 | 예시 값 | 설명 |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `https://goods-swap-backend-production.up.railway.app` | 백엔드 API 주소 (끝 `/` 없이) |
| `VITE_CONTACT_EMAIL` | `운영자 실제 이메일` | 약관·개인정보처리방침·푸터에 노출되는 문의 이메일 |

> 프론트 환경변수는 빌드 시점에 번들에 포함됩니다. Vercel에서 값을 바꾼 뒤에는 반드시 **Redeploy** 하세요.

### 로컬 개발 환경 (기존과 동일하게 동작)

환경변수를 아무것도 넣지 않아도 아래 기본값으로 로컬에서 그대로 실행됩니다.

| 항목 | 기본값 |
| --- | --- |
| 백엔드 포트 | `8080` (`PORT` 없을 때) |
| DB 주소 | `jdbc:postgresql://localhost:5432/goods_swap` |
| DB 사용자명 | `postgres` |
| DB 비밀번호 | `${DB_PASSWORD}` (로컬에서는 기존처럼 환경변수로 설정) |
| `JPA_DDL_AUTO` | `update` |
| CORS 허용 origin | `http://localhost:5173` |
| 프론트 API 주소 | `http://localhost:8080` (`frontend/.env.example` 참고) |

---

## 5. 오픈 전 체크리스트

배포가 끝났다고 바로 오픈하지 말고, 아래 항목을 하나씩 확인하세요.

- [ ] **문의 이메일 교체**: Vercel의 `VITE_CONTACT_EMAIL`에 실제 운영자 이메일을 입력했는지 확인합니다. 기본값 `support@example.com`이 그대로 노출되면 약관·개인정보처리방침·푸터의 연락처가 동작하지 않습니다. 교체 후 Redeploy.
- [ ] **`ALLOWED_ORIGINS` 최종 확인**: Vercel 실제 주소(https 포함, 끝 `/` 없음)가 정확히 들어 있는지 확인합니다.
- [ ] **`JWT_SECRET` 강도**: 32바이트 이상의 추측하기 어려운 문자열인지 확인합니다. 저장소에 커밋된 적이 없어야 합니다.
- [ ] **`JPA_DDL_AUTO`**: 첫 배포에서 테이블 생성(`update`) 확인 후, 운영 안정화 시 `validate`로 전환합니다.
- [ ] **관리자 계정 지정**: 배포 서비스에서 회원가입한 뒤, Railway → Postgres 서비스 → **Data/Query** 탭(또는 psql)에서 아래 SQL을 실행합니다.

  ```sql
  UPDATE users SET role = 'ADMIN' WHERE email = '운영자_가입_이메일@example.com';
  ```

  - 관리자 계정으로 로그인 → 마이페이지의 `🛡️ 관리자 대시보드` 버튼 또는 `/admin` 주소로 진입해 신고·제재 관리가 열리는지 확인합니다.
- [ ] **로컬 빌드 확인**: 배포 전에 로컬에서 프론트 빌드가 통과하는지 확인합니다.

  ```bash
  cd frontend
  npm install
  npm run build
  ```

- [ ] **백엔드 빌드/테스트 확인 (가능하면)**: `cd backend && ./mvnw test` (Windows는 `.\mvnw.cmd test`).
- [ ] **핵심 흐름 점검**: 회원가입(약관 동의 체크) → 로그인 → 게시글 작성 → 교환 신청 → 채팅 → 마이페이지 → `/terms`, `/privacy` 접속 및 새로고침 → 푸터 링크 동작.
- [ ] **약관·개인정보처리방침 시행일**: `TermsPage.tsx`, `PrivacyPage.tsx`의 시행일이 실제 오픈일과 맞는지 확인합니다.
- [ ] **OG 태그 미리보기**: X(트위터) 등에 서비스 주소를 공유했을 때 제목·설명 카드가 정상 표시되는지 확인합니다. (X 공유 미리보기는 캐시가 있을 수 있으니 잠시 후 다시 확인하세요.)
- [ ] **DB 백업**: Railway Postgres의 백업/스냅샷 정책을 확인합니다.

---

## 6. 자주 겪는 문제와 해결

| 증상 | 원인 | 해결 |
| --- | --- | --- |
| 브라우저 콘솔에 `CORS policy: No 'Access-Control-Allow-Origin'` | `ALLOWED_ORIGINS`에 프론트 주소가 없거나 오타(끝 `/`, `http`/`https` 불일치) | Railway `ALLOWED_ORIGINS`를 Vercel 주소와 **정확히** 일치시키고 재배포 |
| API 요청이 `http://localhost:8080`으로 나감 | Vercel에 `VITE_API_BASE_URL`이 없거나 Redeploy 안 함 | Vercel 환경변수 확인 → **Redeploy** |
| 백엔드 배포 실패 / 502 | DB 연결 실패, `JWT_SECRET` 누락, 잘못된 `SPRING_DATASOURCE_URL` | Railway **Deploy Logs** 확인. `jdbc:postgresql://호스트:포트/DB명` 형식인지, `DB_PASSWORD`가 맞는지 확인 |
| 회원가입/로그인 후 401 | `JWT_SECRET`이 32바이트 미만이거나 배포 중 바뀜 | 32바이트 이상 고정값으로 설정 후 재배포(기존 토큰은 다시 로그인) |
| `/terms` 새로고침 시 404 | `vercel.json` rewrites 미적용 | Vercel **Root Directory**가 `frontend`인지 확인 후 Redeploy |
| Docker 빌드에서 `mvnw` 오류 | 빌드 캐시/네트워크 문제 | Railway에서 **Redeploy** → **Clear build cache** 후 재시도 |
| 표·컬럼 관련 SQL 오류 | `JPA_DDL_AUTO=validate`인데 테이블이 없음 | 첫 배포는 `update`로 테이블 생성 후 `validate`로 전환 |

---

## 7. 남은 수동 단계 요약

1. Railway 프로젝트 생성 → PostgreSQL 추가 → GitHub 저장소 `backend` 루트로 백엔드 배포 → Variables 입력 → 도메인 생성
2. Vercel에 `frontend` 루트로 배포 → `VITE_API_BASE_URL`, `VITE_CONTACT_EMAIL` 입력
3. Railway `ALLOWED_ORIGINS`에 Vercel 주소 입력 → 재배포
4. 회원가입 후 관리자 계정 `role = 'ADMIN'` SQL 실행
5. 실제 문의 이메일·약관 시행일 최종 확인
