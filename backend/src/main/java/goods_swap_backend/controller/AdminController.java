
package goods_swap_backend.controller;

import goods_swap_backend.entity.User;
import goods_swap_backend.service.AdminService;
import goods_swap_backend.service.JwtService;
import goods_swap_backend.service.UserService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;
    private final JwtService jwtService;
    private final UserService userService;

    public AdminController(
            AdminService adminService,
            JwtService jwtService,
            UserService userService) {
        this.adminService = adminService;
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
            case "회원을 찾을 수 없습니다.":
            case "문의를 찾을 수 없습니다.":
                return HttpStatus.NOT_FOUND;
            default:
                return HttpStatus.BAD_REQUEST;
        }
    }

    private ResponseEntity<Map<String, String>> errorResponse(
            String message,
            String fallback) {
        String resolvedMessage = (message != null && !message.isBlank())
                ? message
                : fallback;

        return ResponseEntity.status(resolveStatus(resolvedMessage))
                .body(Map.of("message", resolvedMessage));
    }

    // 관리자 여부 확인 (JWT 필수)
    @GetMapping("/me/check")
    public ResponseEntity<?> checkAdmin(
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        try {
            User user = getLoggedInUser(authorization);

            return ResponseEntity.ok(Map.of("isAdmin", user.isAdmin()));

        } catch (IllegalArgumentException e) {
            return errorResponse(e.getMessage(), "로그인이 필요합니다.");
        } catch (Exception e) {
            return errorResponse(e.getMessage(), "관리자 권한을 확인하지 못했습니다.");
        }
    }

    // 신고·제재 게시글 목록 (관리자 전용)
    @GetMapping("/reports")
    public ResponseEntity<?> getReports(
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        try {
            User user = getLoggedInUser(authorization);
            adminService.verifyAdmin(user);

            List<Map<String, Object>> reports = adminService.getReportedPosts();

            return ResponseEntity.ok(reports);

        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of(
                            "message",
                            e.getMessage() != null
                                    ? e.getMessage()
                                    : AdminService.ADMIN_REQUIRED_MESSAGE));
        } catch (IllegalArgumentException e) {
            return errorResponse(e.getMessage(), "신고 목록을 불러오지 못했습니다.");
        } catch (Exception e) {
            return errorResponse(e.getMessage(), "신고 목록을 불러오지 못했습니다.");
        }
    }

    // 게시글 복구 (관리자 전용)
    @PutMapping("/posts/{postId}/restore")
    public ResponseEntity<?> restorePost(
            @PathVariable Long postId,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        try {
            User user = getLoggedInUser(authorization);
            adminService.verifyAdmin(user);

            return ResponseEntity.ok(adminService.restorePost(postId));

        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of(
                            "message",
                            e.getMessage() != null
                                    ? e.getMessage()
                                    : AdminService.ADMIN_REQUIRED_MESSAGE));
        } catch (IllegalArgumentException e) {
            return errorResponse(e.getMessage(), "게시글 복구에 실패했습니다.");
        } catch (Exception e) {
            return errorResponse(e.getMessage(), "게시글 복구에 실패했습니다.");
        }
    }

    // 게시글 강제 삭제 (관리자 전용)
    @PutMapping("/posts/{postId}/delete")
    public ResponseEntity<?> forceDeletePost(
            @PathVariable Long postId,
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestBody(required = false) Map<String, String> request) {
        try {
            User user = getLoggedInUser(authorization);
            adminService.verifyAdmin(user);

            String reason = request != null ? request.get("reason") : null;

            return ResponseEntity.ok(adminService.forceDeletePost(postId, reason));

        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of(
                            "message",
                            e.getMessage() != null
                                    ? e.getMessage()
                                    : AdminService.ADMIN_REQUIRED_MESSAGE));
        } catch (IllegalArgumentException e) {
            return errorResponse(e.getMessage(), "게시글 강제 삭제에 실패했습니다.");
        } catch (Exception e) {
            return errorResponse(e.getMessage(), "게시글 강제 삭제에 실패했습니다.");
        }
    }

    // 계정 이용 제한 해제 (관리자 전용)
    @PutMapping("/users/{userId}/unlock")
    public ResponseEntity<?> unlockUser(
            @PathVariable Long userId,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        try {
            User user = getLoggedInUser(authorization);
            adminService.verifyAdmin(user);

            return ResponseEntity.ok(adminService.unlockUser(userId));

        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of(
                            "message",
                            e.getMessage() != null
                                    ? e.getMessage()
                                    : AdminService.ADMIN_REQUIRED_MESSAGE));
        } catch (IllegalArgumentException e) {
            return errorResponse(e.getMessage(), "계정 제한 해제에 실패했습니다.");
        } catch (Exception e) {
            return errorResponse(e.getMessage(), "계정 제한 해제에 실패했습니다.");
        }
    }

    // 가입 회원 현황 목록 (관리자 전용, 최신 가입순)
    @GetMapping("/users")
    public ResponseEntity<?> getUsers(
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        try {
            User user = getLoggedInUser(authorization);
            adminService.verifyAdmin(user);

            List<Map<String, Object>> users = adminService.getUsers();

            return ResponseEntity.ok(users);

        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of(
                            "message",
                            e.getMessage() != null
                                    ? e.getMessage()
                                    : AdminService.ADMIN_REQUIRED_MESSAGE));
        } catch (IllegalArgumentException e) {
            return errorResponse(e.getMessage(), "회원 목록을 불러오지 못했습니다.");
        } catch (Exception e) {
            return errorResponse(e.getMessage(), "회원 목록을 불러오지 못했습니다.");
        }
    }

    // 1:1 문의 전체 목록 (관리자 전용)
    @GetMapping("/inquiries")
    public ResponseEntity<?> getInquiries(
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        try {
            User user = getLoggedInUser(authorization);
            adminService.verifyAdmin(user);

            List<Map<String, Object>> inquiries = adminService.getInquiries();

            return ResponseEntity.ok(inquiries);

        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of(
                            "message",
                            e.getMessage() != null
                                    ? e.getMessage()
                                    : AdminService.ADMIN_REQUIRED_MESSAGE));
        } catch (IllegalArgumentException e) {
            return errorResponse(e.getMessage(), "문의 목록을 불러오지 못했습니다.");
        } catch (Exception e) {
            return errorResponse(e.getMessage(), "문의 목록을 불러오지 못했습니다.");
        }
    }

    // 1:1 문의 처리 완료 (관리자 전용)
    @PatchMapping("/inquiries/{inquiryId}/resolve")
    public ResponseEntity<?> resolveInquiry(
            @PathVariable Long inquiryId,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        try {
            User user = getLoggedInUser(authorization);
            adminService.verifyAdmin(user);

            return ResponseEntity.ok(adminService.resolveInquiry(inquiryId));

        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of(
                            "message",
                            e.getMessage() != null
                                    ? e.getMessage()
                                    : AdminService.ADMIN_REQUIRED_MESSAGE));
        } catch (IllegalArgumentException e) {
            return errorResponse(e.getMessage(), "문의 처리에 실패했습니다.");
        } catch (Exception e) {
            return errorResponse(e.getMessage(), "문의 처리에 실패했습니다.");
        }
    }
}
