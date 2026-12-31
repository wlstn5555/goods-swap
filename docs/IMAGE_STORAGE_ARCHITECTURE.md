# GOODS SWAP 이미지 저장 구조 개선 설계서

> 상태: **설계 제안 (미구현)** — 현재 코드는 압축된 Base64 Data URL을 PostgreSQL에 저장합니다.
> 목적: 이미지 데이터를 외부 오브젝트 스토리지(Cloudinary / AWS S3 / Cloudflare R2)로 옮기기 위한 현황 분석·후보 비교·전환 아키텍처·마이그레이션 절차를 정리합니다.
> 기준 커밋: `main` (`c29c30f`, PR #21 머지 후)

---

## 1. 현재 구조

### 1-1. 업로드 흐름 (PR #17 반영 후)

```
[파일 선택]
   │  FileReader / Image → <canvas>
   ▼
compressImageToDataUrl(file)              frontend/src/utils/imageCompress.ts
   │  - 긴 변 maxDimension 이하로 비율 유지 축소
   │  - 투명 PNG → 흰 배경 합성 후 JPEG
   │  - GIF는 애니메이션 보존을 위해 원본 그대로
   ▼
data:image/jpeg;base64,/9j/4AAQ...        (Data URL 문자열)
   │
   ▼
JSON.stringify([...])  →  POST/PUT /api/posts · /api/applications · /api/users
   │
   ▼
PostgreSQL TEXT 컬럼에 문자열 그대로 저장
```

### 1-2. 저장 위치와 제한

| 대상 | 엔티티 · 컬럼 | 형식 | 개수 | 클라이언트 제한·압축 |
| --- | --- | --- | --- | --- |
| 교환 게시글 사진 | `TradePost.images` → `trade_posts.images` (`TEXT`) | Data URL 문자열의 JSON 배열 | 최대 3장 | 원본 파일 크기 제한 없음, **긴 변 1200px · JPEG 품질 0.78** |
| 교환 신청 사진 | `TradeApplication.images` → `trade_applications.images` (`TEXT`) | Data URL 문자열의 JSON 배열 | 최대 5장 | 원본 2MB 이하, 1200px · JPEG 0.78 |
| 프로필 사진 | `User.profileImage` → `users.profile_image` (`TEXT`) | Data URL 문자열 1개 | 1장 | 원본 1MB 이하, **긴 변 512px · JPEG 0.8** |

- 응답: 게시글·신청 응답의 `images`(배열), 회원 응답의 `profileImage`(문자열)로 그대로 내려가고, 프론트는 `<img src={dataUrl}>`로 표시합니다.
- 실측 효과(PR #17): 게시글 사진 1장 **4.1MB → 약 0.1MB**.
- 참고로 `chat_messages`는 PR #10에서 자체 채팅 UI가 제거되어 더 이상 사용자 흐름에 쓰이지 않으며, 배송지 정보는 수집·저장하지 않습니다.

### 1-3. 현재 구조의 한계

1. **DB 행 비대화**: 0.1MB Base64 문자열은 원본 바이너리(≈75KB)보다 약 33% 큰 텍스트이며, PostgreSQL TOAST로 밀려나도 같은 테이블·백업에 포함됩니다. 게시글 1만 건 × 3장이면 약 3GB가 DB에 쌓입니다.
2. **목록 응답 비대화**: 목록 API가 게시글마다 `images` 배열을 포함하므로 20건 목록이 수 MB가 될 수 있어 초기 로딩·모바일 데이터 소모가 큽니다.
3. **캐시·CDN 불가**: Data URL은 URL이 아니어서 브라우저 캐시·CDN·이미지 최적화(WebP/AVIF 변환, 반응형 srcset)를 적용할 수 없습니다.
4. **DB 리소스 경합**: 이미지 조회가 DB 커넥션·I/O·WAL/복제 트래픽을 함께 소비합니다. 이미지가 늘수록 게시글 조회의 핵심 DB 부하가 커집니다.
5. **백업·복구 비용**: DB 백업·스냅샷 크기가 이미지 용량에 비례해 커지고, 이미지 하나 복구하려면 DB 복원이 필요합니다.
6. **삭제·수정 비용**: 사진을 바꾸면 큰 TEXT 컬럼을 통째로 다시 쓰고, 삭제해도 TOAST 공간 회수는 VACUUM 이후에나 이뤄집니다.
7. **요청 크기 한도**: 게시글 사진 3장 + 신청 5장이 하나의 JSON으로 나가므로 리버스 프록시·Spring 요청 크기 설정에 의존합니다.

---

## 2. 목표 아키텍처

### 2-1. 전체 흐름

```
[브라우저]                                      [Spring Boot API]                     [오브젝트 스토리지 + CDN]
   │  1) 선택한 파일을 Canvas로 압축 (기존 그대로)        │                                      │
   │     → Blob (image/jpeg, 최대 1200px/512px)         │                                      │
   │                                                    │                                      │
   │  2) POST /api/uploads/images  {purpose, contentType, sizeBytes}
   │ ──────────────────────────────────────────────────▶│  로그인·권한·용량 검증                  │
   │  3) { uploadUrl, method, headers, key, publicUrl, expiresAt }
   │ ◀──────────────────────────────────────────────────│  서명된 업로드 URL 발급(짧은 TTL)        │
   │                                                    │                                      │
   │  4) PUT uploadUrl  (본문: 이미지 바이너리)            │                                      │
   │ ─────────────────────────────────────────────────────────────────────────────────────────▶│
   │  5) 200/201                                        │                                      │
   │                                                    │                                      │
   │  6) POST/PUT /api/posts (images: [publicUrl, ...]) │  URL이 우리 스토리지의 키 형식·소유자(prefix)인지 재검증
   │ ──────────────────────────────────────────────────▶│  DB에는 key 또는 publicUrl 문자열만 저장       │
   │                                                    │                                      │
   │  <img src="https://cdn.../posts/12/uuid.jpg">      │                                      │
   │ ◀──────────────────────────────────── CDN 엣지 캐시 ──────────────────────────────────────│
```

### 2-2. 핵심 원칙

- **DB에는 URL(또는 key)만**: `TEXT` 컬럼에 넣는 값은 100~200자 수준의 주소가 됩니다. 기존 컬럼 타입·JSON 배열 형태를 그대로 쓸 수 있어 스키마 변경을 최소화합니다.
- **클라이언트 압축은 유지(PR #17)**: 서버·스토리지 비용과 업로드 시간을 줄이는 가장 효과적인 단계이므로 그대로 두고, 결과만 Data URL 대신 `Blob`으로 받아 스토리지에 직접 올립니다.
- **업로드는 서버를 거치지 않는다(권장)**: Railway 무료 플랜의 메모리·대역폭을 이미지가 잡아먹지 않도록 서명 업로드(presigned PUT / Cloudinary unsigned·signed upload)를 사용합니다. 구현이 단순한 **서버 경유 multipart 업로드**(`POST /api/uploads/images`에 파일 본문)를 1단계로 두고, 트래픽이 늘면 서명 업로드로 바꾸는 단계적 접근도 가능합니다.
- **읽기는 공개 CDN URL**: 프로필·게시글 이미지는 이미 공개 화면에 노출되는 데이터이므로 비공개 서명 GET보다 공개 읽기 + 긴 `Cache-Control` + 고유 키(업로드마다 UUID)가 단순하고 빠릅니다.
- **표시 호환**: 프론트 렌더러는 `data:`로 시작하면 그대로, `http(s)://`면 그대로 `<img src>`에 넣으므로 마이그레이션 중 혼재 상태도 문제없이 표시됩니다.

### 2-3. 오브젝트 키 규칙

```
{env}/posts/{postId 또는 draft}/{uuid}.jpg
{env}/applications/{applicationId 또는 draft}/{uuid}.jpg
{env}/users/{userId}/profile/{uuid}.jpg
```

- 경로에 `userId`를 포함해 **소유자 검증**(서버는 `images`에 담긴 URL의 prefix가 로그인한 사용자의 허용 prefix인지 확인)과 삭제 권한 검사를 단순화합니다.
- `draft/`에 임시 업로드한 뒤 게시글 저장 시 연결하고, 게시글 삭제 시 연결된 키를 삭제합니다. 주기적 정리 작업이 `draft/`의 24시간 이상 지난 고아 파일을 제거합니다.

---

## 3. 후보 비교

| 항목 | Cloudinary | AWS S3 + CloudFront | Cloudflare R2 |
| --- | --- | --- | --- |
| 성격 | 이미지 전문 SaaS (저장+변환+CDN+관리 UI) | 범용 오브젝트 스토리지 + CDN | S3 호환 오브젝트 스토리지, **egress 무료** |
| 변환·최적화 | URL 파라미터로 리사이즈·WebP/AVIF·크롭 즉시 (`w_400,f_auto,q_auto`) | Lambda@Edge / CloudFront Functions 등 별도 구성 필요 | Cloudflare Images(유료) 또는 Workers 연동, 기본은 원본 제공 |
| 업로드 방식 | unsigned/signed upload preset, 서버 서명 | Presigned PUT URL (SigV4) | Presigned PUT URL (S3 API 호환) |
| 버킷 공개·도메인 | 기본 제공 CDN 도메인 | CloudFront 도메인 또는 커스텀 도메인 | `*.r2.dev` 개발용 또는 커스텀 도메인(무료, 도메인 필요) |
| 비용 구조 | 크레딧 기반 무료 플랜 + 유료 | 스토리지·요청·**egress 과금** | 스토리지·요청 과금, **egress 무료** |
| 무료 한도(대략) | 월 25 크레딧 수준 (변환·저장 합산, 공식 가격 페이지 확인 필요) | 12개월 제한 무료 티어, 이후 유료 | 월 10GB 저장·Class A/B 요청 무료 한도, 이후 유료(공식 가격 페이지 확인 필요) |
| 설정 난이도 | 낮음 (계정·preset만 만들면 됨) | 중간 (IAM·버킷 정책·CloudFront·CORS) | 낮음~중간 (S3 API 키, 공개 도메인 설정) |
| 국내 접근성 | 글로벌 CDN | CloudFront 엣지 | Cloudflare 엣지 |
| 적합한 경우 | **이미지 변환·관리가 귀찮고 포트폴리오에서 시각적 효과를 원할 때** | AWS 생태계·IAM 세밀 제어가 필요할 때 | **비용을 최소화하고 S3 호환 코드로 가고 싶을 때** |
| 백엔드 변경량 | Cloudinary SDK/서명 업로드, URL은 `res.cloudinary.com/...` | AWS SDK v2(S3Presigner) | AWS SDK v2를 `endpointOverride`로 R2에 연결 → **S3와 코드 거의 동일** |

> ⚠️ 위 무료 한도·요금은 **초안 작성 시점의 일반적 값**이며 수시로 바뀝니다. 도입 전 각 서비스 공식 가격 페이지에서 확인하세요.

### 권장안

1. **최소 코드 변경·이미지 최적화까지 원함 → Cloudinary**
   - 무료 플랜에서 `f_auto,q_auto,w_800` 같은 변환 URL을 바로 쓸 수 있어, 목록·상세·프로필에서 같은 원본의 다른 크기를 서빙하기 쉽습니다.
   - 업로드 preset에 도메인·용량 제한을 걸 수 있고, 관리 화면에서 사용량·악성 파일을 다룰 수 있습니다.
2. **S3 호환 코드로 이식성·무료 egress를 원함 → Cloudflare R2**
   - AWS SDK v2(S3Presigner)로 구현하면 endpoint만 바꿔 S3로 이전할 수 있습니다. 트래픽이 늘어도 egress 무료라 비용 위험이 낮습니다.
   - 변환은 원본 JPEG 1200px가 이미 작으므로, 필요할 때 CSS 크기 조절·`<img loading="lazy">`로 충분할 수 있습니다.
3. **AWS S3 + CloudFront**: 포트폴리오에 AWS 경험을 강조하고 싶다면 IAM 최소 권한·버킷 정책까지 구성하는 옵션. 단, 무료 티어 이후 egress 과금에 유의.

---

## 4. API 계약 (제안)

### 4-1. 업로드 티켓 발급 — `POST /api/uploads/images` (로그인 필수)

요청:

```json
{
  "purpose": "POST",
  "contentType": "image/jpeg",
  "sizeBytes": 104857
}
```

- `purpose`: `POST` | `APPLICATION` | `PROFILE` (용도별 허용 용량·개수 제한에 사용)
- `contentType`: `image/jpeg`, `image/png`, `image/webp`, `image/gif`만 허용
- `sizeBytes`: 용도별 상한 (`POST`/`APPLICATION` 1MB, `PROFILE` 300KB 권장) — 실제 크기는 스토리지 정책으로도 강제

응답:

```json
{
  "key": "prod/posts/draft/8f2c1e0a-...jpg",
  "publicUrl": "https://cdn.example.com/prod/posts/draft/8f2c1e0a-...jpg",
  "uploadUrl": "https://...presigned...",
  "method": "PUT",
  "headers": { "Content-Type": "image/jpeg" },
  "expiresAt": "2026-12-31T05:20:00Z"
}
```

- Cloudinary를 쓸 때는 `uploadUrl`(presigned POST)과 `fields`, `publicUrl`(변환 파라미터 없는 원본 URL)을 같은 형태로 내려주면 프론트는 스토리지 종류를 몰라도 됩니다.

### 4-2. 저장 시 서버 검증

- 게시글·신청·프로필 저장 API는 `images`/`profileImage`로 들어온 URL이
  1) 설정된 스토리지 공개 도메인으로 시작하고,
  2) 로그인 사용자의 허용 prefix(`{env}/users/{userId}/...`, `{env}/posts/draft/...` 등)에 속하며,
  3) `data:` 스킴이 아닌지 확인합니다. 아니면 `400`.
- (R2/S3) 저장 전에 `HEAD`로 객체 존재·Content-Type·Content-Length도 확인하면 유령 URL 저장을 막을 수 있습니다.

### 4-3. 삭제 — `DELETE /api/uploads/images?key=...` (또는 게시글·프로필 수정 API 내부 처리)

- 소유자 prefix 검증 후 스토리지 객체 삭제 + DB 참조 제거.
- 게시글 삭제·사진 교체·프로필 사진 제거 시 서버에서 함께 정리합니다(프론트의 별도 삭제 요청에 의존하지 않음).

---

## 5. 백엔드 변경 설계

```
goods_swap_backend/
├── storage/
│   ├── ImageStorage.java              ← 인터페이스 (createUploadTicket, delete, publicUrlOf, isOwnedUrl)
│   ├── CloudinaryImageStorage.java    ← Cloudinary 구현
│   ├── S3CompatibleImageStorage.java  ← AWS SDK v2 S3Presigner (S3 · R2 공용, endpoint로 구분)
│   └── StorageProperties.java         ← @ConfigurationProperties("app.storage")
└── controller/UploadController.java   ← POST /api/uploads/images, DELETE /api/uploads/images
```

- `ImageStorage` 인터페이스 하나만 두고 `app.storage.provider=cloudinary|s3|r2`로 선택하면 로컬 개발에서는 `data:` URL 허용(기존 동작 유지)으로 되돌리기도 쉽습니다.
- 환경변수(제안):

| 변수 | 설명 |
| --- | --- |
| `STORAGE_PROVIDER` | `cloudinary` / `s3` / `r2` / `none`(기존 Base64 유지) |
| `STORAGE_PUBLIC_BASE_URL` | CDN 공개 주소 (예: `https://cdn.goods-swap.example`) |
| `STORAGE_BUCKET` · `STORAGE_REGION` | S3/R2 버킷·리전(R2는 `auto`) |
| `STORAGE_ENDPOINT` | R2: `https://<accountid>.r2.cloudflarestorage.com` |
| `STORAGE_ACCESS_KEY` · `STORAGE_SECRET_KEY` | S3/R2 자격 증명 (Railway Variables에만 저장) |
| `STORAGE_UPLOAD_URL_TTL_SECONDS` | 서명 업로드 URL 유효 시간(기본 300) |
| `CLOUDINARY_CLOUD_NAME` · `CLOUDINARY_API_KEY` · `CLOUDINARY_API_SECRET` | Cloudinary 사용 시 |

- 의존성: Cloudinary면 `com.cloudinary:cloudinary-http5`, S3/R2면 `software.amazon.awssdk:s3`(presigner 포함).
- CORS: 서명 PUT 업로드용으로 버킷/R2/Cloudinary에 프론트 origin(`https://goods-swap.vercel.app`, `http://localhost:5173`)의 `PUT` 허용을 설정합니다. **앱 서버 `SecurityConfig` CORS와 별개**이므로 빠뜨리면 업로드만 preflight에서 막힙니다.
- `SecurityConfig`: `/api/uploads/**`는 기본 `authenticated()`로 충분(새 permitAll 불필요).

---

## 6. DB · 프론트엔드 변경

### 6-1. DB

- 스키마 변경 없이 기존 `TEXT` 컬럼(`trade_posts.images`, `trade_applications.images`, `users.profile_image`)에 URL 문자열을 저장하는 방식이 **1차 권장안**입니다.
  - `images`는 지금처럼 JSON 배열 문자열(`["https://cdn.../a.jpg", ...]`)로 유지 → API 응답 형태 동일.
- (선택) 삭제·정리를 정확히 하려면 `image_keys` 파생 컬럼을 두거나 URL에서 키를 추출하는 유틸을 둡니다. 이 경우 `JPA_DDL_AUTO=update`로 컬럼 추가 후 백필합니다.

### 6-2. 프론트엔드

- `utils/imageCompress.ts`에 `compressImageToBlob(file, options): Promise<Blob>`를 추가하고 기존 `compressImageToDataUrl`은 미리보기용으로 남깁니다.
- `utils/uploadApi.ts` 신설: `uploadImage(blob, purpose)` → 티켓 발급 → `fetch(uploadUrl, {method, headers, body: blob})` → `publicUrl` 반환.
- `CreateTradePostPage`, `ProductDetailPage`(신청 사진), `MyPage`(프로필)의 저장 단계에서 Data URL 대신 `uploadImage` 결과 URL을 전송합니다.
- 저장 전 미리보기는 `URL.createObjectURL(blob)`로 표시합니다.
- `STORAGE_PROVIDER=none`(기존)일 때를 위해 응답이 `data:` URL이어도 렌더링은 그대로 동작합니다(수정 최소).

---

## 7. 마이그레이션 단계

| 단계 | 내용 | 검증·롤백 |
| --- | --- | --- |
| **0. 사전 점검** | 현재 `images`/`profile_image`의 Data URL 건수·총 용량·최대 길이 측정 (`SELECT count(*), pg_size_pretty(sum(octet_length(images))) ...`) | 측정값으로 비용·소요 시간 추정 |
| **1. 스토리지 준비** | 버킷·CDN·업로드 CORS·자격 증명 설정, `STORAGE_PROVIDER`를 Railway Variables에 추가 | 테스트 계정 업로드 1건 → 공개 URL 200 확인 |
| **2. 신규 쓰기 전환** | 프론트 배포(Blob 압축 + 업로드), 서버 URL 검증 활성화. 기존 Data URL은 계속 읽기·표시 | 게시글·신청·프로필 각 1건 생성 후 DB에 `https://` URL만 저장됐는지 확인 |
| **3. 기존 데이터 이관** | 일회성 배치(스크립트 또는 임시 관리자 API): Data URL을 디코드→스토리지 업로드→컬럼 값 치환. 100건 단위 트랜잭션, 실패 건 로그 | 이관 후 임의 5건 표시 확인, `SELECT count(*) ... WHERE images LIKE 'data:%'` = 0 확인 |
| **4. 정리** | 이관 완료 후 DB `VACUUM FULL`(또는 점검 시간 `pg_repack`)으로 TOAST 공간 회수, 목록 API에서 `images` 축약(썸네일 URL만) 검토 | 응답 크기·로딩 속도 비교 |
| **롤백** | `STORAGE_PROVIDER=none`으로 되돌리면 신규 쓰기는 기존 Data URL 경로로 복귀(2단계까지는 코드에 기존 경로 유지). 이관된 URL은 그대로 표시 가능하므로 데이터 손실 없음 | — |

---

## 8. 보안 · 개인정보 고려사항

- **업로드 검증**: Content-Type 화이트리스트 + 용량 상한(스토리지 정책·서명 조건으로도 강제), 서버에서 필요 시 매직 바이트(`FF D8 FF`, `89 50 4E 47`, `52 49 46 46`, `47 49 46 38`) 확인.
- **EXIF 제거**: Canvas 재인코딩 JPEG는 EXIF(촬영 위치 포함)가 제거됩니다. GIF는 원본을 유지하므로 **GIF 업로드는 서버에서 거부하거나 EXIF 제거를 보장**하세요(프로필 사진은 GIF 불허 권장).
- **서명 URL 최소 권한**: 특정 키·Content-Type·Content-Length만 허용하고 TTL을 짧게(5분) 둡니다. 서명 키·API Secret은 저장소·프론트 번들에 절대 넣지 않습니다.
- **키 소유자 검증**: 저장 시·삭제 시 로그인 사용자 prefix 검증으로 남의 파일 덮어쓰기·삭제를 차단합니다. 키는 추측 불가한 UUID를 포함합니다.
- **버킷 공개 범위**: 읽기만 공개, 쓰기·목록 조회(ListBucket)는 금지. 관리자 대시보드 응답에 오픈채팅 링크·이메일 등이 섞이지 않도록 기존 `AdminServiceTest` 기준 유지.
- **악용 대응**: 신고 누적 게시글(`hidden`/`deleted`)의 이미지는 스토리지에서도 비공개·삭제 처리할 수 있게 키를 남겨 둡니다. 업로드 빈도 제한(예: 분당 N회)으로 저장소 악용을 막습니다.
- **개인정보 최소화 원칙 유지**: 이미지 외의 이름·주소·연락처는 계속 수집하지 않으며, 새 저장소에도 개인 식별 정보를 넣지 않습니다.

---

## 9. 비용·용량 추정 (예시)

가정: 압축 후 게시글 사진 평균 100KB, 게시글당 평균 2.5장, 프로필 평균 30KB.

| 규모 | 이미지 수 | 스토리지 용량 | 비고 |
| --- | --- | --- | --- |
| 게시글 1,000건 | 약 2,500장 | 약 250MB | 무료 한도 안에서 충분 |
| 게시글 10,000건 | 약 25,000장 | 약 2.5GB | R2 무료 10GB 이내, Cloudinary 무료 한도는 월 대역폭·변환에 따라 조정 필요 |
| 게시글 100,000건 | 약 25만 장 | 약 25GB | R2 저비용 구간, S3는 egress 비용 주의 |

- 월 트래픽(egress)은 "이미지 1장당 평균 100KB × 월 조회수"로 추정합니다. 예: 목록·상세 합계 월 100만 이미지 조회 = 약 100GB. **R2는 egress 무료**, Cloudinary는 크레딧·대역폭 정책, S3+CloudFront는 과금 대상입니다.
- 모든 후보에서 DB에서 이미지를 빼는 것만으로 DB 스토리지·백업·응답 크기 이득은 즉시 발생합니다.

---

## 10. 결정 체크리스트

- [ ] 업로드 방식: **서명 업로드(권장)** vs 서버 경유 multipart — 1차 구현 난이도와 Railway 메모리 여유를 보고 결정
- [ ] 제공자 선택: Cloudinary(변환 편의) / Cloudflare R2(비용·S3 호환) / AWS S3+CloudFront(AWS 경험) — 무료 한도는 도입 시점 공식 문서로 재확인
- [ ] 프로필 사진 GIF 허용 여부(EXIF 미제거 문제)
- [ ] 목록 API에서 이미지 배열을 1장(썸네일)만 내려줄지
- [ ] 마이그레이션 배치 도구: 일회성 Java 스크립트 vs 관리자 API
- [ ] `STORAGE_PROVIDER=none` 폴백을 언제까지 유지할지
