
package goods_swap_backend.controller;

import goods_swap_backend.entity.TradeMatch;
import goods_swap_backend.entity.User;
import goods_swap_backend.service.TradeMatchService;
import goods_swap_backend.service.JwtService;
import goods_swap_backend.service.UserService;

import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/matches")
@CrossOrigin(origins = "http://localhost:5173")
public class TradeMatchController {

    private final TradeMatchService matchService;
    private final JwtService jwtService;
    private final UserService userService;

    public TradeMatchController(
            TradeMatchService matchService,
            JwtService jwtService,
            UserService userService) {

        this.matchService = matchService;
        this.jwtService = jwtService;
        this.userService = userService;
    }

    // 로그인 사용자 확인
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
            case "매칭 정보를 찾을 수 없습니다.":
            case "게시글을 찾을 수 없습니다.":
            case "매칭된 신청을 찾을 수 없습니다.":
                return HttpStatus.NOT_FOUND;
            case "매칭된 거래 당사자만 운송장 정보를 입력할 수 있습니다.":
            case "매칭된 거래 당사자만 거래 완료 처리할 수 있습니다.":
            case "매칭된 거래 당사자만 매칭 정보를 조회할 수 있습니다.":
                return HttpStatus.FORBIDDEN;
            default:
                return HttpStatus.BAD_REQUEST;
        }
    }

    private String errorMessage(IllegalArgumentException e) {
        return e.getMessage() != null
                ? e.getMessage()
                : "매칭 처리에 실패했습니다.";
    }

    // 매칭 확정
    @PostMapping("/post/{postId}/confirm/{applicationId}")
    public ResponseEntity<?> confirmMatch(
            @PathVariable Long postId,
            @PathVariable Long applicationId,
            @RequestHeader("Authorization") String authorization) {

        try {
            User user = getLoggedInUser(authorization);

            TradeMatch match = matchService.confirmMatch(
                    postId,
                    applicationId,
                    user.getId());

            return ResponseEntity.ok(match);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));

        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // 매칭 정보 조회 (게시글 기준)
    @GetMapping("/post/{postId}")
    public ResponseEntity<?> getMatch(
            @PathVariable Long postId,
            @RequestHeader("Authorization") String authorization) {

        try {
            User user = getLoggedInUser(authorization);

            TradeMatch match = matchService.getMatchByPostId(
                    postId,
                    user.getId());

            if (match == null) {
                return ResponseEntity.notFound().build();
            }

            return ResponseEntity.ok(match);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // 매칭 단건 조회 (상태·운송장 정보 포함)
    @GetMapping("/{matchId}")
    public ResponseEntity<?> getMatchById(
            @PathVariable Long matchId,
            @RequestHeader(value = "Authorization", required = false) String authorization) {

        try {
            User user = getLoggedInUser(authorization);

            TradeMatch match = matchService.getMatchById(
                    matchId,
                    user.getId());

            return ResponseEntity.ok(match);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(resolveStatus(e.getMessage()))
                    .body(Map.of("message", errorMessage(e)));
        }
    }

    // 운송장 정보 저장/수정 (본인 쪽만)
    @PutMapping("/{matchId}/tracking")
    public ResponseEntity<?> updateTracking(
            @PathVariable Long matchId,
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestBody(required = false) Map<String, String> request) {

        try {
            User user = getLoggedInUser(authorization);

            String carrier = request != null
                    ? request.get("carrier")
                    : null;

            String trackingNumber = request != null
                    ? request.get("trackingNumber")
                    : null;

            TradeMatch match = matchService.updateTracking(
                    matchId,
                    user.getId(),
                    carrier,
                    trackingNumber);

            return ResponseEntity.ok(match);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(resolveStatus(e.getMessage()))
                    .body(Map.of("message", errorMessage(e)));
        }
    }

    // 거래 완료 처리
    @PutMapping("/{matchId}/complete")
    public ResponseEntity<?> completeMatch(
            @PathVariable Long matchId,
            @RequestHeader(value = "Authorization", required = false) String authorization) {

        try {
            User user = getLoggedInUser(authorization);

            TradeMatch match = matchService.completeMatch(
                    matchId,
                    user.getId());

            return ResponseEntity.ok(match);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(resolveStatus(e.getMessage()))
                    .body(Map.of("message", errorMessage(e)));
        }
    }
}
