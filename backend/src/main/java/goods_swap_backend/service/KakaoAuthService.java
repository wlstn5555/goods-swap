package goods_swap_backend.service;

import goods_swap_backend.entity.User;
import goods_swap_backend.repository.UserRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

// 카카오 OAuth2 로그인 / 회원가입 서비스
// - 인가 코드 → 액세스 토큰 교환 (https://kauth.kakao.com/oauth/token)
// - 액세스 토큰 → 카카오 사용자 정보 조회 (https://kapi.kakao.com/v2/user/me)
// - kakaoId 기준으로 기존 회원 로그인 또는 신규 회원 생성 후 JWT 발급
// 비밀 키(KAKAO_REST_API_KEY, KAKAO_CLIENT_SECRET)는 application.properties의
// 환경변수 자리표시자를 통해서만 주입되며 코드에 하드코딩하지 않는다.
@Service
public class KakaoAuthService {

    private static final Logger log =
            LoggerFactory.getLogger(KakaoAuthService.class);

    public static final String KAKAO_AUTHORIZE_URL =
            "https://kauth.kakao.com/oauth/authorize";
    public static final String KAKAO_TOKEN_URL =
            "https://kauth.kakao.com/oauth/token";
    public static final String KAKAO_USER_INFO_URL =
            "https://kapi.kakao.com/v2/user/me";

    public static final String NOT_CONFIGURED_MESSAGE =
            "카카오 로그인이 아직 준비 중이에요. 관리자가 카카오 API 키를 설정하면 바로 사용할 수 있어요.";

    private static final int NICKNAME_MAX_LENGTH = 30;
    private static final int EMAIL_MAX_LENGTH = 100;
    private static final int KAKAO_ID_MAX_LENGTH = 64;

    private final UserRepository userRepository;
    private final JwtService jwtService;
    private final BCryptPasswordEncoder passwordEncoder;
    private final RestClient restClient;

    private final String restApiKey;
    private final String clientSecret;
    private final String defaultRedirectUri;

    public KakaoAuthService(
            UserRepository userRepository,
            JwtService jwtService,
            @Value("${kakao.rest-api-key:}") String restApiKey,
            @Value("${kakao.client-secret:}") String clientSecret,
            @Value("${kakao.redirect-uri:http://localhost:5173/auth/kakao/callback}")
            String defaultRedirectUri) {

        this.userRepository = userRepository;
        this.jwtService = jwtService;
        this.passwordEncoder = new BCryptPasswordEncoder();
        this.restClient = RestClient.builder().build();
        this.restApiKey = restApiKey;
        this.clientSecret = clientSecret;
        this.defaultRedirectUri = defaultRedirectUri;
    }

    // 카카오 키가 설정되어 있는지 여부
    public boolean isConfigured() {
        return restApiKey != null && !restApiKey.isBlank();
    }

    // 서버 기본 Redirect URI
    public String getDefaultRedirectUri() {
        return defaultRedirectUri;
    }

    // 요청 redirectUri가 비어 있으면 서버 기본값을 사용한다.
    public String resolveRedirectUri(String redirectUri) {
        if (redirectUri != null && !redirectUri.isBlank()) {
            return redirectUri.trim();
        }

        return defaultRedirectUri;
    }

    // 카카오 로그인 인가 URL 생성
    public String buildAuthorizeUrl(String redirectUri) {

        if (!isConfigured()) {
            throw new IllegalStateException(NOT_CONFIGURED_MESSAGE);
        }

        String resolvedRedirectUri = resolveRedirectUri(redirectUri);

        return KAKAO_AUTHORIZE_URL
                + "?response_type=code"
                + "&client_id=" + urlEncode(restApiKey)
                + "&redirect_uri=" + urlEncode(resolvedRedirectUri);
    }

    // 인가 코드 → 액세스 토큰 교환
    public String exchangeCodeForAccessToken(String code, String redirectUri) {

        if (!isConfigured()) {
            throw new IllegalStateException(NOT_CONFIGURED_MESSAGE);
        }

        if (code == null || code.isBlank()) {
            throw new IllegalArgumentException("카카오 인가 코드가 없습니다.");
        }

        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "authorization_code");
        form.add("client_id", restApiKey);
        form.add("redirect_uri", resolveRedirectUri(redirectUri));
        form.add("code", code.trim());

        if (clientSecret != null && !clientSecret.isBlank()) {
            form.add("client_secret", clientSecret);
        }

        try {
            Map<String, Object> response = restClient.post()
                    .uri(KAKAO_TOKEN_URL)
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .accept(MediaType.APPLICATION_JSON)
                    .body(form)
                    .retrieve()
                    .body(new ParameterizedTypeReference<Map<String, Object>>() {
                    });

            String accessToken = response != null
                    ? asString(response.get("access_token"))
                    : null;

            if (accessToken == null || accessToken.isBlank()) {
                throw new IllegalArgumentException(
                        "카카오 액세스 토큰을 받지 못했습니다. 다시 시도해 주세요.");
            }

            return accessToken;

        } catch (RestClientResponseException e) {
            log.warn("카카오 토큰 교환 실패 (status={}): {}",
                    e.getStatusCode(),
                    e.getResponseBodyAsString());
            throw new IllegalArgumentException(
                    "카카오 인가 코드가 만료되었거나 올바르지 않습니다. 다시 시도해 주세요.");

        } catch (ResourceAccessException e) {
            log.warn("카카오 토큰 서버 연결 실패: {}", e.getMessage());
            throw new IllegalArgumentException(
                    "카카오 서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.");
        }
    }

    // 액세스 토큰 → 카카오 사용자 정보 조회
    public KakaoUserInfo fetchKakaoUser(String accessToken) {

        if (accessToken == null || accessToken.isBlank()) {
            throw new IllegalArgumentException("카카오 액세스 토큰이 없습니다.");
        }

        try {
            Map<String, Object> response = restClient.get()
                    .uri(KAKAO_USER_INFO_URL)
                    .header("Authorization", "Bearer " + accessToken)
                    .accept(MediaType.APPLICATION_JSON)
                    .retrieve()
                    .body(new ParameterizedTypeReference<Map<String, Object>>() {
                    });

            if (response == null) {
                throw new IllegalArgumentException(
                        "카카오 사용자 정보를 불러오지 못했습니다.");
            }

            String kakaoId = extractKakaoId(response);

            if (kakaoId == null || kakaoId.isBlank()) {
                throw new IllegalArgumentException(
                        "카카오 사용자 식별자를 확인하지 못했습니다.");
            }

            Map<String, Object> properties = asMap(response.get("properties"));
            Map<String, Object> kakaoAccount =
                    asMap(response.get("kakao_account"));
            Map<String, Object> profile = kakaoAccount != null
                    ? asMap(kakaoAccount.get("profile"))
                    : null;

            String nickname = firstNonBlank(
                    asString(properties != null ? properties.get("nickname") : null),
                    asString(profile != null ? profile.get("nickname") : null));

            String profileImage = firstNonBlank(
                    asString(properties != null
                            ? properties.get("profile_image")
                            : null),
                    asString(profile != null
                            ? profile.get("profile_image_url")
                            : null));

            String email = kakaoAccount != null
                    ? asString(kakaoAccount.get("email"))
                    : null;

            return new KakaoUserInfo(kakaoId, nickname, email, profileImage);

        } catch (RestClientResponseException e) {
            log.warn("카카오 사용자 정보 조회 실패 (status={}): {}",
                    e.getStatusCode(),
                    e.getResponseBodyAsString());
            throw new IllegalArgumentException(
                    "카카오 사용자 정보를 불러오지 못했습니다. 다시 시도해 주세요.");

        } catch (ResourceAccessException e) {
            log.warn("카카오 사용자 정보 서버 연결 실패: {}", e.getMessage());
            throw new IllegalArgumentException(
                    "카카오 서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.");
        }
    }

    // 카카오 로그인 또는 회원가입 후 기존 로그인 응답과 동일한 형태로 반환
    public Map<String, Object> loginOrSignupWithKakao(
            String code,
            String redirectUri) {

        String accessToken = exchangeCodeForAccessToken(code, redirectUri);
        KakaoUserInfo kakaoUser = fetchKakaoUser(accessToken);

        User user = userRepository.findByKakaoId(kakaoUser.kakaoId())
                .orElse(null);

        boolean newUser = false;

        if (user == null) {
            user = createKakaoUser(kakaoUser);
            newUser = true;
        } else {
            // 기존 카카오 회원: 닉네임은 사용자가 바꿀 수 있으므로 유지하고,
            // 프로필 사진이 비어 있을 때만 카카오 사진으로 채워 준다.
            boolean changed = false;

            if (!"kakao".equals(user.effectiveLoginProvider())) {
                user.setLoginProvider("kakao");
                changed = true;
            }

            if ((user.getProfileImage() == null
                    || user.getProfileImage().isBlank())
                    && kakaoUser.profileImage() != null
                    && !kakaoUser.profileImage().isBlank()) {
                user.setProfileImage(kakaoUser.profileImage());
                changed = true;
            }

            if (changed) {
                user = userRepository.save(user);
            }
        }

        String token = jwtService.generateToken(user.getEmail());

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("message", "카카오 로그인 성공!");
        response.put("token", token);
        response.put("id", user.getId());
        response.put("email", user.getEmail());
        response.put("nickname", user.getNickname());
        response.put("profileImage", user.getProfileImage() == null
                ? ""
                : user.getProfileImage());
        response.put("role", user.effectiveRole());
        response.put("loginProvider", "kakao");
        response.put("isNewUser", newUser);

        return response;
    }

    private User createKakaoUser(KakaoUserInfo kakaoUser) {

        String kakaoId = kakaoUser.kakaoId().trim();

        if (kakaoId.length() > KAKAO_ID_MAX_LENGTH) {
            kakaoId = kakaoId.substring(0, KAKAO_ID_MAX_LENGTH);
        }

        User user = new User();
        user.setKakaoId(kakaoId);
        user.setLoginProvider("kakao");
        user.setNickname(resolveUniqueNickname(kakaoUser.nickname(), kakaoId));
        user.setEmail(resolveUniqueEmail(kakaoUser.email(), kakaoId));
        // 기존 password_hash NOT NULL 제약과 호환되도록 추측 불가능한 랜덤 값의 BCrypt 해시 저장
        user.setPasswordHash(
                passwordEncoder.encode(UUID.randomUUID().toString()));
        user.setProfileImage(kakaoUser.profileImage());
        user.setRole("USER");
        user.setAccountStatus("active");

        return userRepository.save(user);
    }

    private String resolveUniqueNickname(String kakaoNickname, String kakaoId) {

        String base = kakaoNickname != null ? kakaoNickname.trim() : "";

        if (base.isEmpty()) {
            base = "굿즈러_" + shortSuffix(kakaoId);
        }

        base = truncate(base, NICKNAME_MAX_LENGTH);

        if (!userRepository.existsByNickname(base)) {
            return base;
        }

        for (int attempt = 0; attempt < 10; attempt++) {
            String suffix = randomSuffix(4);
            String candidate = truncate(
                    base,
                    NICKNAME_MAX_LENGTH - suffix.length() - 1)
                    + "_" + suffix;

            if (!userRepository.existsByNickname(candidate)) {
                return candidate;
            }
        }

        String fallback = "굿즈러_" + randomSuffix(8);

        while (userRepository.existsByNickname(fallback)) {
            fallback = "굿즈러_" + randomSuffix(8);
        }

        return fallback;
    }

    private String resolveUniqueEmail(String kakaoEmail, String kakaoId) {

        if (kakaoEmail != null && !kakaoEmail.isBlank()) {
            String normalized = kakaoEmail.trim().toLowerCase();

            if (normalized.length() <= EMAIL_MAX_LENGTH
                    && !userRepository.existsByEmail(normalized)) {
                return normalized;
            }
        }

        // 카카오 이메일 동의를 받지 못했거나 이미 다른 계정이 쓰는 경우 내부 식별용 placeholder
        String placeholder = "kakao_" + kakaoId + "@kakao.local";

        if (placeholder.length() <= EMAIL_MAX_LENGTH
                && !userRepository.existsByEmail(placeholder)) {
            return placeholder;
        }

        return "kakao_" + kakaoId + "_" + randomSuffix(4) + "@kakao.local";
    }

    private String extractKakaoId(Map<String, Object> response) {

        Object id = response.get("id");

        if (id == null) {
            return null;
        }

        if (id instanceof Number number) {
            return String.valueOf(number.longValue());
        }

        return String.valueOf(id);
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> asMap(Object value) {
        if (value instanceof Map<?, ?> map) {
            return (Map<String, Object>) map;
        }

        return null;
    }

    private String asString(Object value) {
        if (value == null) {
            return null;
        }

        String text = String.valueOf(value).trim();

        return text.isEmpty() ? null : text;
    }

    private String firstNonBlank(String first, String second) {
        if (first != null && !first.isBlank()) {
            return first;
        }

        return second != null && !second.isBlank() ? second : null;
    }

    private String truncate(String value, int maxLength) {
        if (value == null) {
            return "";
        }

        String trimmed = value.trim();

        return trimmed.length() <= maxLength
                ? trimmed
                : trimmed.substring(0, maxLength).trim();
    }

    private String randomSuffix(int length) {
        String raw = UUID.randomUUID().toString().replace("-", "");

        return raw.substring(0, Math.min(length, raw.length()));
    }

    private String shortSuffix(String kakaoId) {
        if (kakaoId == null || kakaoId.isBlank()) {
            return randomSuffix(4);
        }

        String digits = kakaoId.replaceAll("[^0-9a-zA-Z]", "");

        if (digits.isEmpty()) {
            return randomSuffix(4);
        }

        return digits.length() <= 4
                ? digits
                : digits.substring(digits.length() - 4);
    }

    private String urlEncode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }

    public record KakaoUserInfo(
            String kakaoId,
            String nickname,
            String email,
            String profileImage) {
    }
}
