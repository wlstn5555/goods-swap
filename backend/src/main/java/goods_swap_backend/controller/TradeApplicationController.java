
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
@CrossOrigin(origins = "http://localhost:5173")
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

    // 게시글별 신청 목록
    @GetMapping("/post/{postId}")
    public ResponseEntity<?> getApplicationsByPost(
            @PathVariable Long postId,
            @RequestHeader("Authorization") String authorization) {
        try {
            User user = getLoggedInUser(authorization);

            List<TradeApplication> applications = applicationService.getApplicationsByPost(postId, user.getId());

            return ResponseEntity.ok(applications);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(e.getMessage());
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
            HttpStatus status = "게시글을 찾을 수 없습니다.".equals(e.getMessage())
                    ? HttpStatus.NOT_FOUND
                    : HttpStatus.BAD_REQUEST;
            return ResponseEntity.status(status)
                    .body(Map.of("message", e.getMessage() != null ? e.getMessage() : "요청 처리에 실패했습니다."));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("message", e.getMessage() != null ? e.getMessage() : "요청 처리에 실패했습니다."));
        }
    }

    // 내가 신청한 목록
    @GetMapping("/my")
    public ResponseEntity<?> getMyApplications(
            @RequestHeader("Authorization") String authorization) {
        try {
            User user = getLoggedInUser(authorization);

            return ResponseEntity.ok(
                    applicationService.getApplicationsByUser(user.getId()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(e.getMessage());
        }
    }

    // 교환 신청 등록
    @PostMapping("/post/{postId}")
    public ResponseEntity<?> createApplication(
            @PathVariable Long postId,
            @RequestBody TradeApplication application,
            @RequestHeader("Authorization") String authorization) {
        try {
            User user = getLoggedInUser(authorization);

            TradeApplication saved = applicationService.createApplication(
                    postId,
                    user.getId(),
                    user.getNickname(),
                    application);

            return ResponseEntity.status(HttpStatus.CREATED).body(saved);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(e.getMessage());
        }
    }

    // 신청 수락
    @PutMapping("/post/{postId}/{applicationId}/accept")
    public ResponseEntity<?> acceptApplication(
            @PathVariable Long postId,
            @PathVariable Long applicationId,
            @RequestHeader("Authorization") String authorization) {
        try {
            User user = getLoggedInUser(authorization);

            return ResponseEntity.ok(
                    applicationService.acceptApplication(
                            postId, applicationId, user.getId()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(e.getMessage());
        }
    }

    // 신청 거절
    @PutMapping("/post/{postId}/{applicationId}/reject")
    public ResponseEntity<?> rejectApplication(
            @PathVariable Long postId,
            @PathVariable Long applicationId,
            @RequestHeader("Authorization") String authorization) {
        try {
            User user = getLoggedInUser(authorization);

            return ResponseEntity.ok(
                    applicationService.rejectApplication(
                            postId, applicationId, user.getId()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(e.getMessage());
        }
    }

    // 채팅방용 신청 정보 조회
    @GetMapping("/{applicationId}/chat")
    public ResponseEntity<?> getApplicationForChat(
            @PathVariable Long applicationId,
            @RequestHeader("Authorization") String authorization) {
        try {
            User user = getLoggedInUser(authorization);

            return ResponseEntity.ok(
                    applicationService.getApplicationForChat(
                            applicationId,
                            user.getId()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(e.getMessage());
        }
    }
}
