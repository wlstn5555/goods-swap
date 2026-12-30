
package goods_swap_backend.service;

import goods_swap_backend.entity.User;
import goods_swap_backend.repository.UserRepository;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.regex.Pattern;

@Service
public class UserService {

    // 카카오톡 오픈채팅 링크는 https://open.kakao.com/ 로 시작하는 주소만 허용한다.
    public static final String OPEN_CHAT_URL_PREFIX = "https://open.kakao.com/";

    // 이메일을 받지 않는 신규 회원의 내부 placeholder 이메일 도메인.
    // 기존 DB의 users.email 컬럼(NOT NULL + UNIQUE)을 그대로 유지하기 위해
    // 서버 내부에서만 사용하고 화면·API 응답에는 노출하지 않는다.
    public static final String PLACEHOLDER_EMAIL_DOMAIN = "@id.goodsswap";

    public static final int USERNAME_MIN_LENGTH = 4;
    public static final int USERNAME_MAX_LENGTH = 20;
    public static final int NICKNAME_MIN_LENGTH = 2;
    public static final int NICKNAME_MAX_LENGTH = 15;
    public static final int PASSWORD_MIN_LENGTH = 8;
    public static final int PASSWORD_MAX_LENGTH = 72;

    public static final String USERNAME_RULE_MESSAGE =
            "아이디는 영문 소문자, 숫자, 밑줄(_), 하이픈(-)을 사용해 4~20자로 입력해 주세요.";

    public static final String NICKNAME_RULE_MESSAGE =
            "닉네임은 " + NICKNAME_MIN_LENGTH + "자 이상 "
                    + NICKNAME_MAX_LENGTH + "자 이하로 입력해 주세요.";

    private static final Pattern USERNAME_PATTERN =
            Pattern.compile("^[a-z0-9_-]{4,20}$");

    private static final int OPEN_CHAT_URL_MAX_LENGTH = 255;

    private static final Pattern OPEN_CHAT_URL_PATTERN =
            Pattern.compile("^https://open\\.kakao\\.com/[^\\s\"'<>\\\\]+$");

    private final UserRepository userRepository;
    private final BCryptPasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
        this.passwordEncoder = new BCryptPasswordEncoder();
    }

    // 아이디 형식 검사: 영문 소문자·숫자·_·-, 4~20자
    public static boolean isValidUsernameFormat(String username) {
        return username != null && USERNAME_PATTERN.matcher(username.trim()).matches();
    }

    // 아이디 중복 확인 (형식이 올바르고 아직 사용 중이지 않으면 true)
    @Transactional(readOnly = true)
    public boolean isUsernameAvailable(String username) {
        String trimmed = username == null ? "" : username.trim();

        if (!isValidUsernameFormat(trimmed)) {
            return false;
        }

        return !userRepository.existsByUsername(trimmed);
    }

    // 닉네임 중복 확인 (형식이 올바르고 아직 사용 중이지 않으면 true)
    @Transactional(readOnly = true)
    public boolean isNicknameAvailable(String nickname) {
        String trimmed = nickname == null ? "" : nickname.trim();

        if (trimmed.length() < NICKNAME_MIN_LENGTH
                || trimmed.length() > NICKNAME_MAX_LENGTH) {
            return false;
        }

        return !userRepository.existsByNickname(trimmed);
    }

    // 회원가입 (아이디 + 닉네임 + 비밀번호)
    // 이메일·생년월일은 받지 않는다.
    @Transactional
    public User signup(
            String username,
            String nickname,
            String password) {

        String normalizedUsername = username == null ? "" : username.trim();
        String normalizedNickname = nickname == null ? "" : nickname.trim();

        if (!isValidUsernameFormat(normalizedUsername)) {
            throw new IllegalArgumentException(USERNAME_RULE_MESSAGE);
        }

        if (normalizedNickname.length() < NICKNAME_MIN_LENGTH
                || normalizedNickname.length() > NICKNAME_MAX_LENGTH) {
            throw new IllegalArgumentException(NICKNAME_RULE_MESSAGE);
        }

        if (password == null || password.length() < PASSWORD_MIN_LENGTH) {
            throw new IllegalArgumentException(
                    "비밀번호는 " + PASSWORD_MIN_LENGTH + "자 이상 입력해 주세요.");
        }

        if (password.length() > PASSWORD_MAX_LENGTH) {
            throw new IllegalArgumentException(
                    "비밀번호는 " + PASSWORD_MAX_LENGTH + "자 이하로 입력해 주세요.");
        }

        if (userRepository.existsByUsername(normalizedUsername)) {
            throw new IllegalArgumentException("이미 사용 중인 아이디입니다.");
        }

        if (userRepository.existsByNickname(normalizedNickname)) {
            throw new IllegalArgumentException("이미 사용 중인 닉네임입니다.");
        }

        // 기존 DB의 users.email 컬럼은 NOT NULL + UNIQUE 이므로,
        // 이메일 없이 가입해도 INSERT가 실패하지 않도록 username마다 1:1인
        // 내부 placeholder 이메일을 채운다. (화면·API 응답에는 노출하지 않는다.)
        String placeholderEmail = placeholderEmailFor(normalizedUsername);

        if (userRepository.existsByEmail(placeholderEmail)) {
            throw new IllegalArgumentException("이미 사용 중인 아이디입니다.");
        }

        User user = new User();

        user.setUsername(normalizedUsername);
        user.setNickname(normalizedNickname);
        user.setEmail(placeholderEmail);
        user.setPasswordHash(passwordEncoder.encode(password));
        // users.birth_date 컬럼은 nullable(@Column 기본값)이므로
        // 신규 가입에서는 생년월일을 저장하지 않는다(null).
        // 기존 이메일 가입 회원의 birth_date 값은 그대로 유지된다.

        return userRepository.save(user);
    }

    // 로그인: 아이디(username) 또는 기존 회원의 이메일(email) 어느 쪽으로도 로그인할 수 있다.
    @Transactional(readOnly = true)
    public User login(String identifier, String password) {

        if (identifier == null || identifier.isBlank()
                || password == null || password.isBlank()) {
            throw new IllegalArgumentException(
                    "아이디와 비밀번호를 입력해 주세요.");
        }

        User user = findByIdentifier(identifier.trim())
                .orElseThrow(() -> new IllegalArgumentException(
                        "아이디 또는 비밀번호가 올바르지 않습니다."));

        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new IllegalArgumentException(
                    "아이디 또는 비밀번호가 올바르지 않습니다.");
        }

        return user;
    }

    // 먼저 아이디(findByUsername)로 찾고, 없으면 기존 이메일 가입 계정(findByEmail)으로 다시 찾는다.
    private Optional<User> findByIdentifier(String identifier) {

        String trimmed = identifier.trim();
        String lower = trimmed.toLowerCase();

        Optional<User> byUsername = userRepository.findByUsername(trimmed);

        if (byUsername.isEmpty() && !trimmed.equals(lower)) {
            byUsername = userRepository.findByUsername(lower);
        }

        if (byUsername.isPresent()) {
            return byUsername;
        }

        Optional<User> byEmail = userRepository.findByEmail(trimmed);

        if (byEmail.isEmpty() && !trimmed.equals(lower)) {
            byEmail = userRepository.findByEmail(lower);
        }

        return byEmail;
    }

    // 신규 가입 회원의 내부 placeholder 이메일 (예: id_jindu_01@id.goodsswap)
    public static String placeholderEmailFor(String username) {
        return "id_" + username + PLACEHOLDER_EMAIL_DOMAIN;
    }

    // 내부 placeholder 이메일인지 여부
    public static boolean isPlaceholderEmail(String email) {
        return email != null
                && email.toLowerCase().endsWith(PLACEHOLDER_EMAIL_DOMAIN);
    }

    // API 응답·화면에 보여줄 이메일: 내부 placeholder면 null, 기존 이메일 가입 회원은 실제 이메일
    public static String displayEmail(User user) {
        if (user == null || isPlaceholderEmail(user.getEmail())) {
            return null;
        }

        return user.getEmail();
    }

    // 회원 정보 조회
    @Transactional(readOnly = true)
    public User getUserInfo(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException(
                        "회원 정보를 찾을 수 없습니다."));
    }

    // 프로필 수정 (기존 호출부 호환용: 오픈채팅 링크는 변경하지 않는다)
    @Transactional
    public User updateProfile(
            String email,
            String nickname,
            String profileImage) {

        return updateProfile(email, nickname, profileImage, null, false);
    }

    // 프로필 수정 (카카오톡 오픈채팅 링크 포함)
    @Transactional
    public User updateProfile(
            String email,
            String nickname,
            String profileImage,
            String openChatUrl,
            boolean openChatUrlProvided) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException(
                        "회원 정보를 찾을 수 없습니다."));

        if (nickname == null || nickname.isBlank()) {
            throw new IllegalArgumentException("닉네임을 입력해 주세요.");
        }

        if (nickname.length() > 30) {
            throw new IllegalArgumentException(
                    "닉네임은 30자 이하로 입력해 주세요.");
        }

        if (!user.getNickname().equals(nickname)
                && userRepository.existsByNickname(nickname)) {
            throw new IllegalArgumentException(
                    "이미 사용 중인 닉네임입니다.");
        }

        user.setNickname(nickname);
        user.setProfileImage(profileImage);

        if (openChatUrlProvided) {
            user.setOpenChatUrl(normalizeOpenChatUrl(openChatUrl));
        }

        return userRepository.save(user);
    }

    // 오픈채팅 링크 검증: 빈 값(null/공백)은 링크 삭제로 허용하고,
    // 값이 있으면 https://open.kakao.com/ 로 시작하는 HTTPS 주소만 허용한다.
    // http://, javascript:, 타 도메인 등은 IllegalArgumentException(400)으로 차단한다.
    public static String normalizeOpenChatUrl(String rawOpenChatUrl) {

        if (rawOpenChatUrl == null || rawOpenChatUrl.isBlank()) {
            return null;
        }

        String trimmed = rawOpenChatUrl.trim();

        if (trimmed.length() > OPEN_CHAT_URL_MAX_LENGTH) {
            throw new IllegalArgumentException(
                    "오픈채팅 링크는 255자 이하로 입력해 주세요.");
        }

        if (!OPEN_CHAT_URL_PATTERN.matcher(trimmed).matches()) {
            throw new IllegalArgumentException(
                    "오픈채팅 링크는 https://open.kakao.com/ 로 시작하는 카카오톡 오픈채팅 주소만 등록할 수 있습니다.");
        }

        return trimmed;
    }

    // 저장된 값 중에서도 허용된 형식의 오픈채팅 링크만 응답에 노출한다. (방어용)
    public static String safeOpenChatUrl(String rawOpenChatUrl) {

        if (rawOpenChatUrl == null || rawOpenChatUrl.isBlank()) {
            return null;
        }

        String trimmed = rawOpenChatUrl.trim();

        if (trimmed.length() > OPEN_CHAT_URL_MAX_LENGTH
                || !OPEN_CHAT_URL_PATTERN.matcher(trimmed).matches()) {
            return null;
        }

        return trimmed;
    }

    // 회원 탈퇴
    @Transactional
    public void deleteAccount(String email, String password) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException(
                        "회원 정보를 찾을 수 없습니다."));

        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new IllegalArgumentException("비밀번호가 올바르지 않습니다.");
        }

        userRepository.delete(user);
    }
}
