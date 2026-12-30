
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

    // 매칭 정보 조회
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
}
