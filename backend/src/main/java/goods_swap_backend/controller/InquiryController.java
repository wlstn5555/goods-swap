package goods_swap_backend.controller;

import goods_swap_backend.entity.Inquiry;
import goods_swap_backend.entity.User;
import goods_swap_backend.service.InquiryService;
import goods_swap_backend.service.JwtService;
import goods_swap_backend.service.UserService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/inquiries")
public class InquiryController {

    private final InquiryService inquiryService;
    private final JwtService jwtService;
    private final UserService userService;

    public InquiryController(
            InquiryService inquiryService,
            JwtService jwtService,
            UserService userService) {
        this.inquiryService = inquiryService;
        this.jwtService = jwtService;
        this.userService = userService;
    }

    // 비로그인 문의도 허용한다. 토큰이 유효하면 작성자 userId를 함께 저장한다.
    private Long resolveOptionalUserId(String authorization) {
        if (authorization == null || !authorization.startsWith("Bearer ")) {
            return null;
        }

        try {
            String token = authorization.substring(7);

            if (!jwtService.validateToken(token)) {
                return null;
            }

            String email = jwtService.getEmail(token);
            User user = userService.getUserInfo(email);

            return user != null ? user.getId() : null;

        } catch (Exception e) {
            // 토큰이 만료·무효하거나 회원이 없으면 비로그인 문의로 처리한다.
            return null;
        }
    }

    // 1:1 문의 접수 (비로그인 허용)
    @PostMapping
    public ResponseEntity<?> createInquiry(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestBody(required = false) Map<String, String> request) {
        try {
            String category = request != null ? request.get("category") : null;
            String contact = request != null ? request.get("contact") : null;
            String nickname = request != null ? request.get("nickname") : null;
            String content = request != null ? request.get("content") : null;

            Inquiry inquiry = inquiryService.createInquiry(
                    category,
                    contact,
                    nickname,
                    content,
                    resolveOptionalUserId(authorization));

            Map<String, Object> result = new LinkedHashMap<>();
            result.put("id", inquiry.getId());
            result.put("status", inquiry.getStatus());
            result.put("message", "문의가 접수됐어요.");

            return ResponseEntity.status(HttpStatus.CREATED).body(result);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "message",
                            e.getMessage() != null
                                    ? e.getMessage()
                                    : "문의 접수에 실패했습니다."));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "문의 접수에 실패했습니다."));
        }
    }
}
