package goods_swap_backend.service;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

class OpenChatUrlValidationTest {

    @Test
    @DisplayName("https://open.kakao.com/ 로 시작하는 주소는 허용한다")
    void acceptsValidOpenChatUrl() {
        assertEquals(
                "https://open.kakao.com/o/abc123",
                UserService.normalizeOpenChatUrl(
                        "  https://open.kakao.com/o/abc123  "));
    }

    @Test
    @DisplayName("빈 값은 링크 삭제(null)로 처리한다")
    void blankBecomesNull() {
        assertNull(UserService.normalizeOpenChatUrl(null));
        assertNull(UserService.normalizeOpenChatUrl(""));
        assertNull(UserService.normalizeOpenChatUrl("   "));
    }

    @Test
    @DisplayName("http://, javascript:, 다른 도메인 주소는 400 오류로 차단한다")
    void rejectsUnsafeUrls() {
        assertThrows(IllegalArgumentException.class,
                () -> UserService.normalizeOpenChatUrl(
                        "http://open.kakao.com/o/abc123"));
        assertThrows(IllegalArgumentException.class,
                () -> UserService.normalizeOpenChatUrl(
                        "javascript:alert(1)"));
        assertThrows(IllegalArgumentException.class,
                () -> UserService.normalizeOpenChatUrl(
                        "https://open.kakao.com.evil.com/o/abc123"));
        assertThrows(IllegalArgumentException.class,
                () -> UserService.normalizeOpenChatUrl(
                        "https://evil.com/open.kakao.com/o/abc123"));
        assertThrows(IllegalArgumentException.class,
                () -> UserService.normalizeOpenChatUrl(
                        "https://open.kakao.com/o/abc 123"));
        assertThrows(IllegalArgumentException.class,
                () -> UserService.normalizeOpenChatUrl(
                        "https://open.kakao.com/"));
        assertThrows(IllegalArgumentException.class,
                () -> UserService.normalizeOpenChatUrl(
                        "https://open.kakao.com/" + "a".repeat(255)));
    }

    @Test
    @DisplayName("저장된 값 중 허용되지 않은 링크는 응답에서 null로 숨긴다")
    void safeOpenChatUrlHidesInvalidValues() {
        assertNull(UserService.safeOpenChatUrl("javascript:alert(1)"));
        assertNull(UserService.safeOpenChatUrl("http://open.kakao.com/o/x"));
        assertNull(UserService.safeOpenChatUrl(null));
        assertEquals(
                "https://open.kakao.com/o/abc123",
                UserService.safeOpenChatUrl(
                        "https://open.kakao.com/o/abc123"));
    }
}
