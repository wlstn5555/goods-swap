package goods_swap_backend.controller;

import goods_swap_backend.entity.User;
import goods_swap_backend.service.JjimService;
import goods_swap_backend.service.JwtService;
import goods_swap_backend.service.UserService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@CrossOrigin(origins = "http://localhost:5173")
@RestController
@RequestMapping("/api/jjims")
public class JjimController {

    private final JjimService jjimService;
    private final JwtService jwtService;
    private final UserService userService;

    public JjimController(
            JjimService jjimService,
            JwtService jwtService,
            UserService userService) {
        this.jjimService = jjimService;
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
            case JjimService.NOT_FOUND_POST_MESSAGE:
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

    // 내가 찜한 게시글 ID 목록 (JWT 필수)
    @GetMapping("/my")
    public ResponseEntity<?> getMyJjims(
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        try {
            User user = getLoggedInUser(authorization);

            return ResponseEntity.ok(
                    jjimService.getMyJjimPostIds(user.getId()));

        } catch (IllegalArgumentException e) {
            return errorResponse(e.getMessage(), "찜 목록을 불러오지 못했습니다.");
        } catch (Exception e) {
            return errorResponse(e.getMessage(), "찜 목록을 불러오지 못했습니다.");
        }
    }

    // 찜하기 / 찜 취소 토글 (JWT 필수)
    @PostMapping("/post/{postId}/toggle")
    public ResponseEntity<?> toggleJjim(
            @PathVariable Long postId,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        try {
            User user = getLoggedInUser(authorization);

            return ResponseEntity.ok(
                    jjimService.toggleJjim(user.getId(), postId));

        } catch (IllegalArgumentException e) {
            return errorResponse(e.getMessage(), "찜 처리에 실패했습니다.");
        } catch (Exception e) {
            return errorResponse(e.getMessage(), "찜 처리에 실패했습니다.");
        }
    }

    // 게시글별 찜 개수 조회 (공개 API, 인증 불필요)
    @GetMapping("/post/{postId}/count")
    public ResponseEntity<?> getJjimCount(
            @PathVariable Long postId) {
        try {
            return ResponseEntity.ok(
                    Map.of("count", jjimService.getJjimCount(postId)));

        } catch (IllegalArgumentException e) {
            return errorResponse(e.getMessage(), "찜 개수를 불러오지 못했습니다.");
        } catch (Exception e) {
            return errorResponse(e.getMessage(), "찜 개수를 불러오지 못했습니다.");
        }
    }
}
