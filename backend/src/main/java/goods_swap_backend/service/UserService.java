
package goods_swap_backend.service;

import goods_swap_backend.entity.User;
import goods_swap_backend.repository.UserRepository;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.regex.Pattern;

@Service
public class UserService {

    // 카카오톡 오픈채팅 링크는 https://open.kakao.com/ 로 시작하는 주소만 허용한다.
    public static final String OPEN_CHAT_URL_PREFIX = "https://open.kakao.com/";

    private static final int OPEN_CHAT_URL_MAX_LENGTH = 255;

    private static final Pattern OPEN_CHAT_URL_PATTERN =
            Pattern.compile("^https://open\\.kakao\\.com/[^\\s\"'<>\\\\]+$");

    private final UserRepository userRepository;
    private final BCryptPasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
        this.passwordEncoder = new BCryptPasswordEncoder();
    }

    // 회원가입
    @Transactional
    public User signup(
            String nickname,
            String email,
            String password,
            String birthDate) {

        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("이미 사용 중인 이메일입니다.");
        }

        if (userRepository.existsByNickname(nickname)) {
            throw new IllegalArgumentException("이미 사용 중인 닉네임입니다.");
        }

        if (birthDate == null || birthDate.isBlank()) {
            throw new IllegalArgumentException("생년월일을 입력해 주세요.");
        }

        User user = new User();

        user.setNickname(nickname);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setBirthDate(LocalDate.parse(birthDate));

        return userRepository.save(user);
    }

    // 로그인
    @Transactional(readOnly = true)
    public User login(String email, String password) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException(
                        "이메일 또는 비밀번호가 올바르지 않습니다."));

        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new IllegalArgumentException(
                    "이메일 또는 비밀번호가 올바르지 않습니다.");
        }

        return user;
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
