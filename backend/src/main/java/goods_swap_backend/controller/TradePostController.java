
package goods_swap_backend.controller;

import goods_swap_backend.entity.TradePost;
import goods_swap_backend.entity.User;
import goods_swap_backend.service.TradePostService;
import goods_swap_backend.service.JwtService;
import goods_swap_backend.service.UserService;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;

import java.util.Map;
import java.util.List;

@RestController
@RequestMapping("/api/posts")
public class TradePostController {

    private final TradePostService tradePostService;
    private final JwtService jwtService;
    private final UserService userService;

    public TradePostController(
            TradePostService tradePostService,
            JwtService jwtService,
            UserService userService) {
        this.tradePostService = tradePostService;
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
    // 없는 글은 404, 작성자가 아니면 403, 그 밖의 잘못된 요청은 400으로 내려준다.
    private HttpStatus resolveStatus(String message) {
        if (message == null) {
            return HttpStatus.BAD_REQUEST;
        }

        switch (message) {
            case "로그인이 필요합니다.":
            case "유효하지 않은 로그인 토큰입니다.":
            case "회원 정보를 찾을 수 없습니다.":
                return HttpStatus.UNAUTHORIZED;
            case TradePostService.FORBIDDEN_UPDATE_MESSAGE:
            case TradePostService.FORBIDDEN_DELETE_MESSAGE:
                return HttpStatus.FORBIDDEN;
            case TradePostService.NOT_FOUND_POST_MESSAGE:
                return HttpStatus.NOT_FOUND;
            default:
                return HttpStatus.BAD_REQUEST;
        }
    }

    private ResponseEntity<Map<String, String>> errorResponse(String message) {
        String resolvedMessage = (message != null && !message.isBlank())
                ? message
                : "잘못된 요청입니다.";

        return ResponseEntity.status(resolveStatus(resolvedMessage))
                .body(Map.of("message", resolvedMessage));
    }

    // 전체 게시글 조회
    @GetMapping
    public ResponseEntity<?> getAllPosts() {
        return ResponseEntity.ok(tradePostService.getAllPosts());
    }

    // 게시글 상세 조회
    @GetMapping("/{id}")
    public ResponseEntity<?> getPost(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(tradePostService.getPost(id));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // 회원별 게시글 조회
    @GetMapping("/user/{userId}")
    public ResponseEntity<?> getPostsByUser(@PathVariable Long userId) {
        return ResponseEntity.ok(tradePostService.getPostsByUser(userId));
    }

    // 카테고리별 게시글 조회
    @GetMapping("/category/{category}")
    public ResponseEntity<?> getPostsByCategory(
            @PathVariable String category) {
        return ResponseEntity.ok(
                tradePostService.getPostsByCategory(category));
    }

    // 게시글 등록
    @PostMapping
    public ResponseEntity<?> createPost(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestBody TradePost post) {
        try {
            User user = getLoggedInUser(authorization);

            TradePost savedPost = tradePostService.createPost(
                    post, user.getId(), user.getNickname());

            return ResponseEntity.status(HttpStatus.CREATED).body(savedPost);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // 게시글 수정
    @PutMapping("/{id}")
    public ResponseEntity<?> updatePost(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable Long id,
            @RequestBody TradePost updatedPost) {
        try {
            User user = getLoggedInUser(authorization);

            TradePost savedPost = tradePostService.updatePost(
                    id, user.getId(), updatedPost);

            return ResponseEntity.ok(savedPost);

        } catch (IllegalArgumentException e) {
            return errorResponse(e.getMessage());
        }
    }

    // 게시글 삭제
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deletePost(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable Long id) {
        try {
            User user = getLoggedInUser(authorization);

            tradePostService.deletePost(id, user.getId());

            return ResponseEntity.ok(
                    Map.of("message", "게시글이 삭제되었습니다."));

        } catch (IllegalArgumentException e) {
            return errorResponse(e.getMessage());
        }
    }
}
