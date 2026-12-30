
package goods_swap_backend.controller;

import goods_swap_backend.entity.TradeReview;
import goods_swap_backend.entity.User;
import goods_swap_backend.service.JwtService;
import goods_swap_backend.service.TradeReviewService;
import goods_swap_backend.service.UserService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@CrossOrigin(origins = "http://localhost:5173")
@RestController
@RequestMapping("/api/reviews")
public class TradeReviewController {

    private final TradeReviewService reviewService;
    private final JwtService jwtService;
    private final UserService userService;

    public TradeReviewController(
            TradeReviewService reviewService,
            JwtService jwtService,
            UserService userService) {

        this.reviewService = reviewService;
        this.jwtService = jwtService;
        this.userService = userService;
    }

    // JWT로 로그인 사용자 확인
    private User getLoggedInUser(String authorization) {

        if (authorization == null
                || !authorization.startsWith("Bearer ")) {
            throw new IllegalArgumentException("로그인이 필요합니다.");
        }

        String token = authorization.substring(7);

        if (!jwtService.validateToken(token)) {
            throw new IllegalArgumentException(
                    "유효하지 않은 로그인 토큰입니다.");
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
            case TradeReviewService.NOT_FOUND_USER_MESSAGE:
            case "매칭 정보를 찾을 수 없습니다.":
            case "게시글을 찾을 수 없습니다.":
            case "매칭된 신청을 찾을 수 없습니다.":
                return HttpStatus.NOT_FOUND;
            case "매칭된 거래 당사자만 후기를 작성할 수 있습니다.":
            case "매칭된 거래 당사자만 확인할 수 있습니다.":
                return HttpStatus.FORBIDDEN;
            default:
                return HttpStatus.BAD_REQUEST;
        }
    }

    private String errorMessage(Exception e) {
        return e.getMessage() != null
                ? e.getMessage()
                : "후기 처리에 실패했습니다.";
    }

    private Integer parseRating(Object value) {

        if (value == null) {
            return null;
        }

        if (value instanceof Number number) {
            double numberValue = number.doubleValue();

            if (numberValue != Math.floor(numberValue)) {
                return null;
            }

            return (int) numberValue;
        }

        try {
            return Integer.valueOf(String.valueOf(value).trim());
        } catch (NumberFormatException e) {
            return null;
        }
    }

    // 교환 후기 작성 (JWT 필수)
    @PostMapping("/match/{matchId}")
    public ResponseEntity<?> createReview(
            @PathVariable Long matchId,
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestBody(required = false) Map<String, Object> request) {

        try {
            User user = getLoggedInUser(authorization);

            Object ratingValue = request != null
                    ? request.get("rating")
                    : null;

            String content = request != null
                    && request.get("content") != null
                    ? String.valueOf(request.get("content"))
                    : null;

            TradeReview review = reviewService.createReview(
                    matchId,
                    user.getId(),
                    user.getNickname(),
                    parseRating(ratingValue),
                    content);

            return ResponseEntity.status(HttpStatus.CREATED).body(review);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(resolveStatus(e.getMessage()))
                    .body(Map.of("message", errorMessage(e)));

        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", errorMessage(e)));
        }
    }

    // 사용자 후기 목록 + 요약 (공개, 비로그인 허용)
    @GetMapping("/user/{userId}")
    public ResponseEntity<?> getUserReviews(@PathVariable Long userId) {

        try {
            return ResponseEntity.ok(
                    reviewService.getUserReviewSummary(userId));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(resolveStatus(e.getMessage()))
                    .body(Map.of("message", errorMessage(e)));
        }
    }

    // 내가 이 매칭에 후기를 작성했는지 확인 (JWT 필수)
    @GetMapping("/match/{matchId}/me")
    public ResponseEntity<?> getMyReviewStatus(
            @PathVariable Long matchId,
            @RequestHeader(value = "Authorization", required = false) String authorization) {

        try {
            User user = getLoggedInUser(authorization);

            return ResponseEntity.ok(
                    reviewService.getMyReviewStatus(matchId, user.getId()));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(resolveStatus(e.getMessage()))
                    .body(Map.of("message", errorMessage(e)));
        }
    }
}
