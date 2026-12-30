
package goods_swap_backend.controller;

import goods_swap_backend.entity.TradeApplication;
import goods_swap_backend.entity.User;
import goods_swap_backend.service.TradeApplicationService;
import goods_swap_backend.service.JwtService;
import goods_swap_backend.service.UserService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/applications")
public class TradeApplicationController {

    private final TradeApplicationService applicationService;
    private final JwtService jwtService;
    private final UserService userService;

    public TradeApplicationController(
            TradeApplicationService applicationService,
            JwtService jwtService,
            UserService userService) {
        this.applicationService = applicationService;
        this.jwtService = jwtService;
        this.userService = userService;
    }

    // 로그인 사용자 확인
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
            case "게시글 작성자만 신청 목록을 조회할 수 있습니다.":
            case "게시글 작성자만 신청을 수락할 수 있습니다.":
            case "게시글 작성자만 신청을 거절할 수 있습니다.":
            case "채팅방 접근 권한이 없습니다.":
                return HttpStatus.FORBIDDEN;
            case "게시글을 찾을 수 없습니다.":
            case "선택한 신청을 찾을 수 없습니다.":
            case "신청을 찾을 수 없습니다.":
            case "교환 신청을 찾을 수 없습니다.":
                return HttpStatus.NOT_FOUND;
            case "이미 신청한 게시글입니다.":
            case "이미 교환이 완료된 게시글입니다.":
            case "이미 처리된 신청입니다.":
                return HttpStatus.CONFLICT;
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

    // 게시글별 신청 목록
    @GetMapping("/post/{postId}")
    public ResponseEntity<?> getApplicationsByPost(
            @PathVariable Long postId,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        try {
            User user = getLoggedInUser(authorization);

            List<TradeApplication> applications = applicationService.getApplicationsByPost(postId, user.getId());

            return ResponseEntity.ok(applications);
        } catch (IllegalArgumentException e) {
            return errorResponse(e.getMessage(), "신청 목록을 불러오지 못했습니다.");
        } catch (Exception e) {
            return errorResponse(e.getMessage(), "신청 목록을 불러오지 못했습니다.");
        }
    }

    // 게시글별 신청 개수 (공개 API, 인증 불필요)
    @GetMapping("/post/{postId}/count")
    public ResponseEntity<?> getApplicationCountByPost(
            @PathVariable Long postId) {
        try {
            return ResponseEntity.ok(
                    Map.of("count", applicationService.getApplicationCountByPost(postId)));
        } catch (IllegalArgumentException e) {
            return errorResponse(e.getMessage(), "교환 신청 개수를 불러오지 못했습니다.");
        } catch (Exception e) {
            return errorResponse(e.getMessage(), "교환 신청 개수를 불러오지 못했습니다.");
        }
    }

    // 내가 신청한 목록
    @GetMapping("/my")
    public ResponseEntity<?> getMyApplications(
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        try {
            User user = getLoggedInUser(authorization);

            return ResponseEntity.ok(
                    applicationService.getApplicationsByUser(user.getId()));
        } catch (IllegalArgumentException e) {
            return errorResponse(e.getMessage(), "신청 목록을 불러오지 못했습니다.");
        } catch (Exception e) {
            return errorResponse(e.getMessage(), "신청 목록을 불러오지 못했습니다.");
        }
    }

    // 교환 신청 등록
    @PostMapping("/post/{postId}")
    public ResponseEntity<?> createApplication(
            @PathVariable Long postId,
            @RequestBody TradeApplication application,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        try {
            User user = getLoggedInUser(authorization);

            TradeApplication saved = applicationService.createApplication(
                    postId,
                    user.getId(),
                    user.getNickname(),
                    application);

            return ResponseEntity.status(HttpStatus.CREATED).body(saved);
        } catch (IllegalArgumentException e) {
            return errorResponse(e.getMessage(), "교환 신청에 실패했습니다.");
        } catch (Exception e) {
            return errorResponse(e.getMessage(), "교환 신청에 실패했습니다.");
        }
    }

    // 신청 수락
    @PutMapping("/post/{postId}/{applicationId}/accept")
    public ResponseEntity<?> acceptApplication(
            @PathVariable Long postId,
            @PathVariable Long applicationId,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        try {
            User user = getLoggedInUser(authorization);

            return ResponseEntity.ok(
                    applicationService.acceptApplication(
                            postId, applicationId, user.getId()));
        } catch (IllegalArgumentException e) {
            return errorResponse(e.getMessage(), "신청 수락에 실패했습니다.");
        } catch (Exception e) {
            return errorResponse(e.getMessage(), "신청 수락에 실패했습니다.");
        }
    }

    // 신청 거절
    @PutMapping("/post/{postId}/{applicationId}/reject")
    public ResponseEntity<?> rejectApplication(
            @PathVariable Long postId,
            @PathVariable Long applicationId,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        try {
            User user = getLoggedInUser(authorization);

            return ResponseEntity.ok(
                    applicationService.rejectApplication(
                            postId, applicationId, user.getId()));
        } catch (IllegalArgumentException e) {
            return errorResponse(e.getMessage(), "신청 거절에 실패했습니다.");
        } catch (Exception e) {
            return errorResponse(e.getMessage(), "신청 거절에 실패했습니다.");
        }
    }

    // 채팅방용 신청 정보 조회
    @GetMapping("/{applicationId}/chat")
    public ResponseEntity<?> getApplicationForChat(
            @PathVariable Long applicationId,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        try {
            User user = getLoggedInUser(authorization);

            return ResponseEntity.ok(
                    applicationService.getApplicationForChat(
                            applicationId,
                            user.getId()));
        } catch (IllegalArgumentException e) {
            return errorResponse(e.getMessage(), "신청 정보를 불러오지 못했습니다.");
        } catch (Exception e) {
            return errorResponse(e.getMessage(), "신청 정보를 불러오지 못했습니다.");
        }
    }
}
