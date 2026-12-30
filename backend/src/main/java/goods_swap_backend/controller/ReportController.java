
package goods_swap_backend.controller;

import goods_swap_backend.entity.User;
import goods_swap_backend.entity.UserNotification;
import goods_swap_backend.service.JwtService;
import goods_swap_backend.service.ReportService;
import goods_swap_backend.service.UserService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@CrossOrigin(origins = "http://localhost:5173")
@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService reportService;
    private final JwtService jwtService;
    private final UserService userService;

    public ReportController(
            ReportService reportService,
            JwtService jwtService,
            UserService userService) {
        this.reportService = reportService;
        this.jwtService = jwtService;
        this.userService = userService;
    }

    // JWT로 로그인 사용자 확인
    private User getLoggedInUser(String authorization) {
        if (authorization == null || !authorization.startsWith("Bearer ")) {
            throw new IllegalArgumentException("로그인이 필요합니다.");
        }

        String token = authorization.substring(7);

        if (!jwtService.validateToken(token)) {
            throw new IllegalArgumentException("유효하지 않은 로그인 토큰입니다.");
        }

        String email = jwtService.getEmail(token);
        return userService.getUserInfo(email);
    }

    // 오류 메시지별 HTTP 상태 코드
    private HttpStatus resolveStatus(String message) {
        if (message == null) {
            return HttpStatus.BAD_REQUEST;
        }

        switch (message) {
            case "로그인이 필요합니다.":
            case "유효하지 않은 로그인 토큰입니다.":
            case "회원 정보를 찾을 수 없습니다.":
                return HttpStatus.UNAUTHORIZED;
            case "게시글을 찾을 수 없습니다.":
            case "알림을 찾을 수 없습니다.":
                return HttpStatus.NOT_FOUND;
            case "본인이 작성한 게시글은 신고할 수 없습니다.":
            case "본인의 알림만 읽음 처리할 수 있습니다.":
                return HttpStatus.FORBIDDEN;
            case "이미 신고한 게시글입니다.":
                return HttpStatus.CONFLICT;
            default:
                return HttpStatus.BAD_REQUEST;
        }
    }

    // 게시글 신고 접수
    @PostMapping("/post/{postId}")
    public ResponseEntity<?> submitReport(
            @PathVariable Long postId,
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestBody(required = false) Map<String, String> request) {
        try {
            User user = getLoggedInUser(authorization);

            String reason = request != null ? request.get("reason") : null;
            String detail = request != null ? request.get("detail") : null;

            Map<String, Object> result = reportService.submitReport(
                    postId, user.getId(), reason, detail);

            return ResponseEntity.status(HttpStatus.CREATED).body(result);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(resolveStatus(e.getMessage()))
                    .body(Map.of(
                            "message",
                            e.getMessage() != null
                                    ? e.getMessage()
                                    : "신고 처리에 실패했습니다."));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of(
                            "message",
                            e.getMessage() != null
                                    ? e.getMessage()
                                    : "신고 처리에 실패했습니다."));
        }
    }

    // 내 DB 알림 목록
    @GetMapping("/my-notifications")
    public ResponseEntity<?> getMyNotifications(
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        try {
            User user = getLoggedInUser(authorization);

            List<UserNotification> notifications = reportService
                    .getMyNotifications(user.getId());

            return ResponseEntity.ok(notifications);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(resolveStatus(e.getMessage()))
                    .body(Map.of(
                            "message",
                            e.getMessage() != null
                                    ? e.getMessage()
                                    : "알림을 불러오지 못했습니다."));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of(
                            "message",
                            e.getMessage() != null
                                    ? e.getMessage()
                                    : "알림을 불러오지 못했습니다."));
        }
    }

    // 내 알림 읽음 처리
    @PutMapping("/my-notifications/{id}/read")
    public ResponseEntity<?> markNotificationRead(
            @PathVariable Long id,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        try {
            User user = getLoggedInUser(authorization);

            UserNotification notification = reportService
                    .markNotificationRead(id, user.getId());

            return ResponseEntity.ok(notification);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(resolveStatus(e.getMessage()))
                    .body(Map.of(
                            "message",
                            e.getMessage() != null
                                    ? e.getMessage()
                                    : "알림 처리에 실패했습니다."));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of(
                            "message",
                            e.getMessage() != null
                                    ? e.getMessage()
                                    : "알림 처리에 실패했습니다."));
        }
    }
}
