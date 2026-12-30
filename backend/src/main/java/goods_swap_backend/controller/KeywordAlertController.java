
package goods_swap_backend.controller;

import goods_swap_backend.entity.KeywordAlert;
import goods_swap_backend.entity.User;
import goods_swap_backend.service.JwtService;
import goods_swap_backend.service.KeywordAlertService;
import goods_swap_backend.service.UserService;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@CrossOrigin(origins = "http://localhost:5173")
@RestController
@RequestMapping("/api/keywords")
public class KeywordAlertController {

    private final KeywordAlertService keywordAlertService;
    private final JwtService jwtService;
    private final UserService userService;

    public KeywordAlertController(
            KeywordAlertService keywordAlertService,
            JwtService jwtService,
            UserService userService) {
        this.keywordAlertService = keywordAlertService;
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
            case KeywordAlertService.NOT_FOUND_KEYWORD_MESSAGE:
                return HttpStatus.NOT_FOUND;
            case KeywordAlertService.FORBIDDEN_KEYWORD_MESSAGE:
                return HttpStatus.FORBIDDEN;
            case KeywordAlertService.DUPLICATE_KEYWORD_MESSAGE:
                return HttpStatus.CONFLICT;
            default:
                return HttpStatus.BAD_REQUEST;
        }
    }

    private String errorMessage(Exception e, String fallback) {
        return e.getMessage() != null && !e.getMessage().isBlank()
                ? e.getMessage()
                : fallback;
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

    // 내 관심 키워드 목록
    @GetMapping("/my")
    public ResponseEntity<?> getMyKeywords(
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        try {
            User user = getLoggedInUser(authorization);

            List<KeywordAlert> keywords = keywordAlertService
                    .getMyKeywords(user.getId());

            return ResponseEntity.ok(keywords);

        } catch (IllegalArgumentException e) {
            return errorResponse(
                    e.getMessage(), "관심 키워드를 불러오지 못했습니다.");
        } catch (Exception e) {
            return errorResponse(
                    e.getMessage(), "관심 키워드를 불러오지 못했습니다.");
        }
    }

    // 관심 키워드 등록
    @PostMapping
    public ResponseEntity<?> addKeyword(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestBody(required = false) Map<String, String> request) {
        try {
            User user = getLoggedInUser(authorization);

            String rawKeyword = request != null
                    ? request.get("keyword")
                    : null;

            KeywordAlert keywordAlert = keywordAlertService
                    .addKeyword(user.getId(), rawKeyword);

            return ResponseEntity.status(HttpStatus.CREATED).body(keywordAlert);

        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of(
                            "message",
                            errorMessage(
                                    e,
                                    KeywordAlertService.DUPLICATE_KEYWORD_MESSAGE)));
        } catch (DataIntegrityViolationException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of(
                            "message",
                            KeywordAlertService.DUPLICATE_KEYWORD_MESSAGE));
        } catch (IllegalArgumentException e) {
            return errorResponse(
                    e.getMessage(), "관심 키워드 등록에 실패했습니다.");
        } catch (Exception e) {
            return errorResponse(
                    e.getMessage(), "관심 키워드 등록에 실패했습니다.");
        }
    }

    // 관심 키워드 삭제
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteKeyword(
            @PathVariable Long id,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        try {
            User user = getLoggedInUser(authorization);

            keywordAlertService.deleteKeyword(user.getId(), id);

            return ResponseEntity.ok(
                    Map.of("message", "관심 키워드가 삭제되었습니다."));

        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of(
                            "message",
                            errorMessage(
                                    e,
                                    KeywordAlertService.FORBIDDEN_KEYWORD_MESSAGE)));
        } catch (IllegalArgumentException e) {
            return errorResponse(
                    e.getMessage(), "관심 키워드 삭제에 실패했습니다.");
        } catch (Exception e) {
            return errorResponse(
                    e.getMessage(), "관심 키워드 삭제에 실패했습니다.");
        }
    }
}
