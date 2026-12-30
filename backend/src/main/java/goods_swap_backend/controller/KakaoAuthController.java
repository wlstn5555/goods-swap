package goods_swap_backend.controller;

import goods_swap_backend.service.KakaoAuthService;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth/kakao")
public class KakaoAuthController {

    private static final Logger log =
            LoggerFactory.getLogger(KakaoAuthController.class);

    private final KakaoAuthService kakaoAuthService;

    public KakaoAuthController(KakaoAuthService kakaoAuthService) {
        this.kakaoAuthService = kakaoAuthService;
    }

    // 카카오 로그인 인가 URL 조회 (공개)
    // 키가 설정되지 않았으면 enabled=false를 내려 프론트가 "준비 중" 안내를 띄운다.
    @GetMapping("/url")
    public ResponseEntity<?> getKakaoAuthUrl(
            @RequestParam(value = "redirectUri", required = false)
            String redirectUri) {

        Map<String, Object> body = new LinkedHashMap<>();

        if (!kakaoAuthService.isConfigured()) {
            body.put("enabled", false);
            body.put("authUrl", "");
            body.put("message", KakaoAuthService.NOT_CONFIGURED_MESSAGE);

            return ResponseEntity.ok(body);
        }

        try {
            String authUrl = kakaoAuthService.buildAuthorizeUrl(redirectUri);

            body.put("enabled", true);
            body.put("authUrl", authUrl);

            return ResponseEntity.ok(body);

        } catch (IllegalStateException e) {
            body.put("enabled", false);
            body.put("authUrl", "");
            body.put("message", e.getMessage());

            return ResponseEntity.ok(body);
        }
    }

    // 카카오 인가 코드 → 로그인/회원가입 + JWT 발급 (공개)
    @PostMapping("/login")
    public ResponseEntity<?> kakaoLogin(
            @RequestBody(required = false) Map<String, String> request) {

        String code = request != null ? request.get("code") : null;
        String redirectUri = request != null ? request.get("redirectUri") : null;

        if (code == null || code.isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "카카오 인가 코드가 없습니다. 다시 로그인해 주세요."));
        }

        try {
            Map<String, Object> result = kakaoAuthService
                    .loginOrSignupWithKakao(code, redirectUri);

            return ResponseEntity.ok(result);

        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of("message", e.getMessage()));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));

        } catch (Exception e) {
            log.error("카카오 로그인 처리 중 예기치 못한 오류", e);

            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "카카오 로그인에 실패했습니다. 잠시 후 다시 시도해 주세요."));
        }
    }
}
