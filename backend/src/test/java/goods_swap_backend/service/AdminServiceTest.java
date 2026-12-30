package goods_swap_backend.service;

import goods_swap_backend.entity.User;
import goods_swap_backend.repository.InquiryRepository;
import goods_swap_backend.repository.ReportRepository;
import goods_swap_backend.repository.TradePostRepository;
import goods_swap_backend.repository.UserNotificationRepository;
import goods_swap_backend.repository.UserRepository;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminServiceTest {

    @Mock
    private ReportRepository reportRepository;

    @Mock
    private TradePostRepository tradePostRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private UserNotificationRepository notificationRepository;

    @Mock
    private InquiryRepository inquiryRepository;

    @InjectMocks
    private AdminService adminService;

    private User newUser(Long id, String username, String nickname, String email) {
        User user = new User();
        user.setId(id);
        user.setUsername(username);
        user.setNickname(nickname);
        user.setEmail(email);
        user.setPasswordHash("$2a$10$secret-hash-should-never-leave-server");
        user.setBirthDate(LocalDate.of(2001, 5, 6));
        user.setOpenChatUrl("https://open.kakao.com/o/secretRoom");
        return user;
    }

    @Test
    @DisplayName("회원 현황은 요청한 최신 가입순 목록을 그대로 반환하고 필요한 필드만 담는다")
    void returnsUsersWithSafeFieldsOnly() {
        User admin = newUser(2L, "admin01", "운영자", "id_admin01@id.goodsswap");
        admin.setRole("ADMIN");

        User legacy = newUser(1L, null, "기존회원", "legacy@example.com");
        legacy.setRole(null);
        legacy.setAccountStatus("suspended");
        legacy.setSuspendedUntil(LocalDateTime.of(2027, 1, 7, 0, 0));
        legacy.setViolationCount(3);

        when(userRepository.findAllByOrderByCreatedAtDescIdDesc())
                .thenReturn(Arrays.asList(admin, legacy));

        List<Map<String, Object>> result = adminService.getUsers();

        assertEquals(2, result.size());

        Map<String, Object> first = result.get(0);
        assertEquals(2L, first.get("id"));
        assertEquals("admin01", first.get("username"));
        assertEquals("운영자", first.get("nickname"));
        assertNull(first.get("email"), "placeholder 이메일은 null이어야 한다");
        assertEquals("ADMIN", first.get("role"));
        assertEquals("active", first.get("accountStatus"));
        assertEquals(0, first.get("violationCount"));
        assertTrue(first.containsKey("createdAt"));
        assertTrue(first.containsKey("suspendedUntil"));

        Map<String, Object> second = result.get(1);
        assertEquals(1L, second.get("id"));
        assertNull(second.get("username"));
        assertEquals("legacy@example.com", second.get("email"));
        assertEquals("USER", second.get("role"), "role이 NULL인 기존 회원은 USER로 취급");
        assertEquals("suspended", second.get("accountStatus"));
        assertEquals(LocalDateTime.of(2027, 1, 7, 0, 0), second.get("suspendedUntil"));
        assertEquals(3, second.get("violationCount"));
    }

    @Test
    @DisplayName("비밀번호 해시·오픈채팅 링크·생년월일·placeholder 이메일은 응답에 절대 포함되지 않는다")
    void neverExposesSensitiveFields() {
        User user = newUser(5L, "jindu_01", "진두", "id_jindu_01@id.goodsswap");
        user.setAccountStatus("banned");

        when(userRepository.findAllByOrderByCreatedAtDescIdDesc())
                .thenReturn(Collections.singletonList(user));

        List<Map<String, Object>> result = adminService.getUsers();

        assertEquals(1, result.size());
        Map<String, Object> item = result.get(0);

        assertFalse(item.containsKey("password"));
        assertFalse(item.containsKey("passwordHash"));
        assertFalse(item.containsKey("openChatUrl"));
        assertFalse(item.containsKey("birthDate"));
        assertFalse(item.containsKey("profileImage"));
        assertNull(item.get("email"));

        String serialized = item.toString();
        assertFalse(serialized.contains("secret-hash"));
        assertFalse(serialized.contains("secretRoom"));
        assertFalse(serialized.contains("id.goodsswap"));
        assertFalse(serialized.contains("2001-05-06"));

        assertEquals("banned", item.get("accountStatus"));
        assertEquals("USER", item.get("role"));
    }
}
