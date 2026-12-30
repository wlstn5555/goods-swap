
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

    // 아이디 중복 확인 (비로그인 허용)
    @GetMapping("/check-username")
    public ResponseEntity<?> checkUsername(
            @RequestParam(value = "username", required = false) String username) {

        String trimmed = username == null ? "" : username.trim();

        if (!UserService.isValidUsernameFormat(trimmed)) {
            return ResponseEntity.badRequest().body(Map.of(
                    "available", false,
                    "message", UserService.USERNAME_RULE_MESSAGE));
        }

        boolean available = userService.isUsernameAvailable(trimmed);

        return ResponseEntity.ok(Map.of(
                "available", available,
                "message", available
                        ? "사용할 수 있는 아이디입니다."
                        : "이미 사용 중인 아이디입니다."));
    }

    // 닉네임 중복 확인 (비로그인 허용)
    @GetMapping("/check-nickname")
    public ResponseEntity<?> checkNickname(
            @RequestParam(value = "nickname", required = false) String nickname) {

        String trimmed = nickname == null ? "" : nickname.trim();

        if (trimmed.length() < UserService.NICKNAME_MIN_LENGTH
                || trimmed.length() > UserService.NICKNAME_MAX_LENGTH) {
            return ResponseEntity.badRequest().body(Map.of(
                    "available", false,
                    "message", UserService.NICKNAME_RULE_MESSAGE));
        }

        boolean available = userService.isNicknameAvailable(trimmed);

        return ResponseEntity.ok(Map.of(
                "available", available,
                "message", available
                        ? "사용할 수 있는 닉네임입니다."
                        : "이미 사용 중인 닉네임입니다."));
    }

    // 회원가입 (아이디 + 닉네임 + 비밀번호)
    // 이메일·생년월일은 받지 않는다. (기존 DB 제약 호환 처리는 UserService.signup 참고)
    @PostMapping("/signup")
    public ResponseEntity<?> signup(
            @RequestBody Map<String, String> request) {

        try {
            String username = request.get("username");
            String nickname = request.get("nickname");
            String password = request.get("password");

            if (username == null || username.isBlank()
                    || nickname == null || nickname.isBlank()
                    || password == null || password.isBlank()) {

                return ResponseEntity.badRequest()
                        .body(Map.of("message", "아이디, 닉네임, 비밀번호를 모두 입력해 주세요."));
            }

            User user = userService.signup(
                    username,
                    nickname,
                    password);

            Map<String, Object> result = new LinkedHashMap<>();
            result.put("message", "회원가입 성공!");
            result.put("id", user.getId());
            result.put("username", user.getUsername());
            result.put("nickname", user.getNickname());
            result.put("email", UserService.displayEmail(user));
            result.put("role", user.effectiveRole());

            return ResponseEntity.status(HttpStatus.CREATED).body(result);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // 로그인 + JWT 발급
    // 요청: { username, password } (신규 회원) 또는 { email, password } (기존 이메일 회원)
    @PostMapping("/login")
    public ResponseEntity<?> login(
            @RequestBody Map<String, String> request) {

        try {
            // 신규 회원은 username, 기존 이메일 회원은 email로 보내므로 둘 다 받는다.
            String identifier = request.get("username");

            if (identifier == null || identifier.isBlank()) {
                identifier = request.get("email");
            }

            String password = request.get("password");

            if (identifier == null || identifier.isBlank()
                    || password == null || password.isBlank()) {

                return ResponseEntity.badRequest()
                        .body(Map.of("message", "아이디와 비밀번호를 입력해 주세요."));
            }

            User user = userService.login(identifier, password);

            String token = jwtService.generateToken(user.getEmail());

            Map<String, Object> result = new LinkedHashMap<>();
            result.put("message", "로그인 성공!");
            result.put("id", user.getId());
            result.put("username", user.getUsername());
            result.put("nickname", user.getNickname());
            result.put("email", UserService.displayEmail(user));
            result.put("role", user.effectiveRole());
            result.put("openChatUrl",
                    UserService.safeOpenChatUrl(user.getOpenChatUrl()));
            result.put("profileImage", user.getProfileImage() == null
                    ? ""
                    : user.getProfileImage());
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
            result.put("username", user.getUsername());
            result.put("nickname", user.getNickname());
            result.put("email", UserService.displayEmail(user));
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
            result.put("username", user.getUsername());
            result.put("nickname", user.getNickname());
            result.put("email", UserService.displayEmail(user));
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
