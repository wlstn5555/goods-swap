package goods_swap_backend.controller;

import goods_swap_backend.entity.ChatMessage;
import goods_swap_backend.entity.User;
import goods_swap_backend.service.ChatMessageService;
import goods_swap_backend.service.JwtService;
import goods_swap_backend.service.UserService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@CrossOrigin(origins = "http://localhost:5173")
@RestController
@RequestMapping("/api/chats")
public class ChatController {

    private final ChatMessageService chatMessageService;
    private final JwtService jwtService;
    private final UserService userService;

    public ChatController(
            ChatMessageService chatMessageService,
            JwtService jwtService,
            UserService userService) {
        this.chatMessageService = chatMessageService;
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
            case ChatMessageService.FORBIDDEN_MESSAGE:
                return HttpStatus.FORBIDDEN;
            case ChatMessageService.NOT_FOUND_APPLICATION_MESSAGE:
            case ChatMessageService.NOT_FOUND_POST_MESSAGE:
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

    // 내 채팅방 목록 (JWT 필수)
    @GetMapping("/rooms")
    public ResponseEntity<?> getMyChatRooms(
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        try {
            User user = getLoggedInUser(authorization);

            return ResponseEntity.ok(
                    chatMessageService.getMyChatRooms(user.getId()));

        } catch (IllegalArgumentException e) {
            return errorResponse(e.getMessage(), "채팅방 목록을 불러오지 못했습니다.");
        } catch (Exception e) {
            return errorResponse(e.getMessage(), "채팅방 목록을 불러오지 못했습니다.");
        }
    }

    // 채팅방 메시지 목록 조회 (JWT 필수)
    @GetMapping("/{applicationId}/messages")
    public ResponseEntity<?> getMessages(
            @PathVariable Long applicationId,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        try {
            User user = getLoggedInUser(authorization);

            List<ChatMessage> messages = chatMessageService
                    .getMessages(applicationId, user.getId());

            return ResponseEntity.ok(messages);

        } catch (IllegalArgumentException e) {
            return errorResponse(e.getMessage(), "채팅 메시지를 불러오지 못했습니다.");
        } catch (Exception e) {
            return errorResponse(e.getMessage(), "채팅 메시지를 불러오지 못했습니다.");
        }
    }

    // 메시지 전송 (JWT 필수)
    @PostMapping("/{applicationId}/messages")
    public ResponseEntity<?> sendMessage(
            @PathVariable Long applicationId,
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestBody(required = false) Map<String, String> request) {
        try {
            User user = getLoggedInUser(authorization);

            String content = request != null
                    ? request.get("content")
                    : null;

            ChatMessage saved = chatMessageService.sendMessage(
                    applicationId,
                    user.getId(),
                    user.getNickname(),
                    content);

            return ResponseEntity.status(HttpStatus.CREATED).body(saved);

        } catch (IllegalArgumentException e) {
            return errorResponse(e.getMessage(), "메시지 전송에 실패했습니다.");
        } catch (Exception e) {
            return errorResponse(e.getMessage(), "메시지 전송에 실패했습니다.");
        }
    }

    // 상대방이 보낸 메시지 읽음 처리 (JWT 필수)
    @PutMapping("/{applicationId}/read")
    public ResponseEntity<?> markMessagesRead(
            @PathVariable Long applicationId,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        try {
            User user = getLoggedInUser(authorization);

            int updated = chatMessageService
                    .markMessagesRead(applicationId, user.getId());

            return ResponseEntity.ok(Map.of(
                    "message", "메시지를 읽음 처리했습니다.",
                    "updated", updated));

        } catch (IllegalArgumentException e) {
            return errorResponse(e.getMessage(), "읽음 처리에 실패했습니다.");
        } catch (Exception e) {
            return errorResponse(e.getMessage(), "읽음 처리에 실패했습니다.");
        }
    }
}
