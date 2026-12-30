# GOODS SWAP 운영정책 (신고 · 자동 제재)

> 적용 버전: PR #2 (`feat/report-and-moderation`)
> 적용 범위: 게시글 신고, 단계별 자동 제재, 제재 사유 알림, 이의제기 및 관리자 복구

## 1. 목적

GOODS SWAP은 굿즈 교환 게시판에서 사기·허위 매물·비매너 행위로부터 회원을 보호하기 위해
아래 기준에 따라 **신고 접수 → 단계별 자동 제재 → 알림 → 이의제기·복구** 절차를 운영한다.
제재는 운영자 개입 없이 자동으로 적용되며, 모든 처리 결과는 DB에 기록된다.

## 2. 신고 접수 규칙

| 항목 | 내용 |
| --- | --- |
| 대상 | 삭제(`deleted`) 상태가 아닌 게시글 |
| 자격 | 로그인한 회원 (JWT Bearer 필수) |
| 본인 신고 | 불가 — `403` |
| 중복 신고 | 같은 회원이 같은 게시글을 두 번 신고 불가 (`reports` 테이블 `(post_id, reporter_id)` 유니크) — `409` |
| 사유 | 필수 선택 (빈 값 불가) — `400` |
| 상세 내용 | 선택 입력 (자유 서술) |

### 신고 사유

1. 사기 의심 / 허위 매물
2. 가품 · 비공식 굿즈
3. 현금 거래 · 외부 연락처 유도
4. 욕설 · 비매너 · 도배/광고
5. 사진 도용
6. 기타

허위 신고가 반복되는 것으로 확인되면 별도의 제재 대상이 될 수 있다.

## 3. 단계별 자동 제재 기준

### 3.1 게시글 제재 (신고 누적 건수 기준)

| 신고 누적 | 게시글 상태 | 화면·기능 변화 | 작성자 알림 |
| --- | --- | --- | --- |
| 1~2건 | `active` (정상) | 변화 없음 | 없음 |
| 3건 이상 | `hidden` (숨김) | 전체·카테고리 목록에서 제외, 상세 화면 상단 안내 배너(사유·처리 시각), 교환 신청 차단 | `report_hidden` |
| 5건 이상 | `deleted` (삭제) | 목록에서 제외, 상세 화면 상단 삭제 안내 배너, 교환 신청 차단, 작성자 위반 횟수 +1 | `report_deleted` |

- 숨김 처리된 게시글에 신고가 추가로 누적되어 5건이 되면 삭제 처리로 전환된다.
- 이미 삭제 처리된 게시글은 추가 신고를 받지 않는다.
- 게시글 상태가 `NULL`인 기존 데이터는 `active`로 간주한다(null-safe).

### 3.2 계정 제재 (삭제 처리된 게시글 = 위반 1회 기준)

| 위반 누적 | 계정 상태 | 기간 | 제한 사항 | 알림 |
| --- | --- | --- | --- | --- |
| 3회 이상 | `suspended` (정지) | 처리 시각 + 7일 (`suspended_until`) | 게시글 작성 차단, 교환 신청 차단 | `account_suspended` |
| 5회 이상 | `banned` (영구 정지) | 영구 | 게시글 작성 차단, 교환 신청 차단 | `account_banned` |

- 정지 기간이 지난 계정은 이후 게시글 작성 또는 교환 신청 시점에 자동으로 `active`로 복구된다.
- 영구 정지(`banned`) 계정은 자동 복구되지 않으며, 관리자 복구 절차로만 해제할 수 있다.
- 계정 상태가 `NULL`인 기존 데이터는 `active`로 간주한다(null-safe).

## 4. 제재 사유 알림

- 신고·제재로 상태가 바뀌면 작성자에게 `user_notifications` 테이블에 알림이 저장된다.
  - 알림에는 처리 사유, 신고 누적 건수, 처리 시각, 후속 제재 기준이 포함된다.
  - 알림 종류: `report_hidden`, `report_deleted`, `account_suspended`, `account_banned`
- 앱의 **내 알림** 화면은 DB 알림과 기존 `localStorage` 알림을 최신순으로 함께 표시한다.
  - 알림을 누르면 읽음 처리(`PUT /api/reports/my-notifications/{id}/read`) 후 연결된 화면으로 이동한다.
  - 본인 알림만 읽음 처리할 수 있다(`403`).

## 5. 이의제기 및 관리자 복구 정책

### 5.1 이의제기

1. 제재 알림을 받은 회원은 제재일로부터 **7일 이내** 운영자에게 이의제기를 접수할 수 있다.
2. 이의제기에는 게시글 ID, 계정 이메일, 제재 내용, 소명 사유(증빙 자료 포함 가능)를 적는다.
3. 동일 사안에 대한 이의제기는 원칙적으로 1회 접수한다.

### 5.2 관리자 검토

관리자는 아래 데이터를 확인해 오신고 여부를 판단한다.

- `reports`: 해당 게시글의 신고 내역(사유·상세·신고자·시각)
- `trade_posts`: `status`, `report_count`, `moderation_reason`, `moderated_at`
- `users`: `violation_count`, `account_status`, `suspended_until`

### 5.3 복구 처리

오신고·과잉 제재로 확인되면 관리자가 직접 DB를 정정한다.

**게시글 복구**

- `status`를 `active`로 변경
- `moderation_reason`, `moderated_at`을 `NULL`로 초기화
- `report_count`는 해당 게시글의 유효 신고 건수로 재계산 (기준 미만이면 노출 재개)

**계정 복구**

- `account_status`를 `active`로 변경하고 `suspended_until`을 `NULL`로 초기화
- 오신고로 판명된 삭제 건에 해당하는 위반 1회를 `violation_count`에서 차감
- 영구 정지 해제는 운영책임자 승인 후 처리한다

**신고 남용 처리**

- 동일 회원의 허위 신고가 반복 확인되면 해당 신고를 무효 처리하고, 별도 기준에 따라 신고 기능 이용을 제한할 수 있다.

## 6. 관련 데이터·API 요약

### 테이블

| 테이블 | 주요 컬럼 |
| --- | --- |
| `reports` | `id`, `post_id`, `reporter_id`, `reason`, `detail`, `created_at` / 유니크 `(post_id, reporter_id)` |
| `user_notifications` | `id`, `user_id`, `type`, `title`, `message`, `link`, `is_read`, `created_at` |
| `trade_posts` (확장) | `status`, `report_count`, `moderation_reason`, `moderated_at` |
| `users` (확장) | `violation_count`, `account_status`, `suspended_until` |

### API

| 메서드 | 경로 | 인증 | 설명 |
| --- | --- | --- | --- |
| `POST` | `/api/reports/post/{postId}` | JWT | 게시글 신고 접수 (`{ "reason": "...", "detail": "..." }`) → `{ reportCount, postStatus, message }` |
| `GET` | `/api/reports/my-notifications` | JWT | 내 DB 알림 목록 (최신순) |
| `PUT` | `/api/reports/my-notifications/{id}/read` | JWT | 내 알림 읽음 처리 |

### 주요 오류 응답

| 상황 | 상태 코드 |
| --- | --- |
| 로그인 필요 / 유효하지 않은 토큰 | `401` |
| 본인 게시글 신고 / 타인 알림 읽음 처리 | `403` |
| 게시글·알림 없음 | `404` |
| 이미 신고한 게시글 | `409` |
| 삭제된 게시글 신고 / 신고 사유 누락 | `400` |
