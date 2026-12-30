
package goods_swap_backend.controller;

import goods_swap_backend.entity.User;
import goods_swap_backend.service.UserService;
import goods_swap_backend.service.JwtService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;
    private final JwtService jwtService;

    public UserController(UserService userService, JwtService jwtService) {
        this.userService = userService;
        this.jwtService = jwtService;
    }

    // 회원가입
    @PostMapping("/signup")
    public ResponseEntity<?> signup(
            @RequestBody Map<String, String> request) {

        try {
            String nickname = request.get("nickname");
            String email = request.get("email");
            String password = request.get("password");
            String birthDate = request.get("birthDate");

            if (nickname == null || nickname.isBlank()
                    || email == null || email.isBlank()
                    || password == null || password.isBlank()
                    || birthDate == null || birthDate.isBlank()) {

                return ResponseEntity.badRequest()
                        .body(Map.of("message", "모든 항목을 입력해 주세요."));
            }

            User user = userService.signup(
                    nickname,
                    email,
                    password,
                    birthDate);

            return ResponseEntity.status(HttpStatus.CREATED).body(
                    Map.of(
                            "message", "회원가입 성공!",
                            "id", user.getId(),
                            "nickname", user.getNickname(),
                            "email", user.getEmail(),
                            "role", user.effectiveRole()));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // 로그인 + JWT 발급
    @PostMapping("/login")
    public ResponseEntity<?> login(
            @RequestBody Map<String, String> request) {

        try {
            String email = request.get("email");
            String password = request.get("password");

            if (email == null || email.isBlank()
                    || password == null || password.isBlank()) {

                return ResponseEntity.badRequest()
                        .body(Map.of("message", "이메일과 비밀번호를 입력해 주세요."));
            }

            User user = userService.login(email, password);

            String token = jwtService.generateToken(user.getEmail());

            Map<String, Object> result = new LinkedHashMap<>();
            result.put("message", "로그인 성공!");
            result.put("id", user.getId());
            result.put("nickname", user.getNickname());
            result.put("email", user.getEmail());
            result.put("role", user.effectiveRole());
            result.put("openChatUrl",
                    UserService.safeOpenChatUrl(user.getOpenChatUrl()));
            result.put("token", token);

            return ResponseEntity.ok(result);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // 로그인한 사용자 정보 조회
    @GetMapping("/me")
    public ResponseEntity<?> getMyInfo(
            @RequestHeader("Authorization") String authorization) {

        try {
            if (authorization == null || !authorization.startsWith("Bearer ")) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("message", "로그인이 필요합니다."));
            }

            String token = authorization.substring(7);

            if (!jwtService.validateToken(token)) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("message", "유효하지 않은 로그인 토큰입니다."));
            }

            String email = jwtService.getEmail(token);
            User user = userService.getUserInfo(email);

            Map<String, Object> result = new LinkedHashMap<>();
            result.put("id", user.getId());
            result.put("nickname", user.getNickname());
            result.put("email", user.getEmail());
            result.put("role", user.effectiveRole());
            result.put("birthDate", user.getBirthDate() == null
                    ? ""
                    : user.getBirthDate().toString());
            result.put("profileImage", user.getProfileImage() == null
                    ? ""
                    : user.getProfileImage());
            result.put("openChatUrl",
                    UserService.safeOpenChatUrl(user.getOpenChatUrl()));

            return ResponseEntity.ok(result);

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "회원 정보를 불러오지 못했습니다."));
        }
    }

    // 프로필 수정
    @PutMapping("/me/profile")
    public ResponseEntity<?> updateProfile(
            @RequestHeader("Authorization") String authorization,
            @RequestBody Map<String, String> request) {

        try {
            if (authorization == null || !authorization.startsWith("Bearer ")) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("message", "로그인이 필요합니다."));
            }

            String token = authorization.substring(7);

            if (!jwtService.validateToken(token)) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("message", "유효하지 않은 로그인 토큰입니다."));
            }

            String email = jwtService.getEmail(token);
            String nickname = request.get("nickname");
            String profileImage = request.get("profileImage");
            String openChatUrl = request.get("openChatUrl");
            boolean openChatUrlProvided = request.containsKey("openChatUrl");

            User user = userService.updateProfile(
                    email,
                    nickname,
                    profileImage,
                    openChatUrl,
                    openChatUrlProvided);

            Map<String, Object> result = new LinkedHashMap<>();
            result.put("message", "프로필이 변경되었습니다.");
            result.put("id", user.getId());
            result.put("nickname", user.getNickname());
            result.put("email", user.getEmail());
            result.put("role", user.effectiveRole());
            result.put("profileImage", user.getProfileImage() == null
                    ? ""
                    : user.getProfileImage());
            result.put("openChatUrl",
                    UserService.safeOpenChatUrl(user.getOpenChatUrl()));

            return ResponseEntity.ok(result);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "프로필 수정에 실패했습니다."));
        }
    }

    // 회원 탈퇴
    @DeleteMapping("/me")
    public ResponseEntity<?> deleteAccount(
            @RequestHeader("Authorization") String authorization,
            @RequestBody Map<String, String> request) {

        try {
            if (authorization == null || !authorization.startsWith("Bearer ")) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("message", "로그인이 필요합니다."));
            }

            String token = authorization.substring(7);

            if (!jwtService.validateToken(token)) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("message", "유효하지 않은 로그인 토큰입니다."));
            }

            String email = jwtService.getEmail(token);
            String password = request.get("password");

            if (password == null || password.isBlank()) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "비밀번호를 입력해 주세요."));
            }

            userService.deleteAccount(email, password);

            return ResponseEntity.ok(
                    Map.of("message", "회원 탈퇴가 완료되었습니다."));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "회원 탈퇴에 실패했습니다."));
        }
    }
}
