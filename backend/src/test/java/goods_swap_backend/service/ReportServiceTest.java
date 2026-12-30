package goods_swap_backend.service;

import goods_swap_backend.entity.Report;
import goods_swap_backend.entity.TradePost;
import goods_swap_backend.entity.User;
import goods_swap_backend.entity.UserNotification;
import goods_swap_backend.repository.ReportRepository;
import goods_swap_backend.repository.TradePostRepository;
import goods_swap_backend.repository.UserNotificationRepository;
import goods_swap_backend.repository.UserRepository;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ReportServiceTest {

    @Mock
    private ReportRepository reportRepository;

    @Mock
    private TradePostRepository tradePostRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private UserNotificationRepository notificationRepository;

    @InjectMocks
    private ReportService reportService;

    private TradePost createPost(Long postId, Long authorId, String status) {
        TradePost post = new TradePost();
        post.setId(postId);
        post.setUserId(authorId);
        post.setAuthorNickname("작성자");
        post.setTitle("테스트 게시글");
        post.setStatus(status);
        post.setReportCount(0);
        return post;
    }

    private User createAuthor(
            Long userId,
            int violationCount,
            String accountStatus) {
        User user = new User();
        user.setId(userId);
        user.setNickname("작성자");
        user.setViolationCount(violationCount);
        user.setAccountStatus(accountStatus);
        return user;
    }

    private List<UserNotification> captureNotifications() {
        ArgumentCaptor<UserNotification> captor =
                ArgumentCaptor.forClass(UserNotification.class);
        verify(notificationRepository, atLeastOnce()).save(captor.capture());
        return captor.getAllValues();
    }

    @Test
    @DisplayName("본인이 작성한 게시글은 신고할 수 없다")
    void submitReport_rejectsOwnPost() {
        TradePost post = createPost(1L, 10L, "active");
        when(tradePostRepository.findById(1L)).thenReturn(Optional.of(post));

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> reportService.submitReport(
                        1L, 10L, "사기 의심 / 허위 매물", null));

        assertEquals(
                "본인이 작성한 게시글은 신고할 수 없습니다.",
                exception.getMessage());
        verify(reportRepository, never()).save(any(Report.class));
    }

    @Test
    @DisplayName("같은 게시글을 중복으로 신고할 수 없다")
    void submitReport_rejectsDuplicateReport() {
        TradePost post = createPost(1L, 10L, "active");
        when(tradePostRepository.findById(1L)).thenReturn(Optional.of(post));
        when(reportRepository.existsByPostIdAndReporterId(1L, 20L))
                .thenReturn(true);

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> reportService.submitReport(
                        1L, 20L, "사기 의심 / 허위 매물", null));

        assertEquals("이미 신고한 게시글입니다.", exception.getMessage());
        verify(reportRepository, never()).save(any(Report.class));
    }

    @Test
    @DisplayName("신고가 3건 누적되면 게시글이 숨김 처리되고 report_hidden 알림이 생성된다")
    void submitReport_hidesPostAtThreeReports() {
        TradePost post = createPost(1L, 10L, "active");
        when(tradePostRepository.findById(1L)).thenReturn(Optional.of(post));
        when(reportRepository.existsByPostIdAndReporterId(1L, 20L))
                .thenReturn(false);
        when(reportRepository.countByPostId(1L)).thenReturn(3L);

        Map<String, Object> result = reportService.submitReport(
                1L, 20L, "사기 의심 / 허위 매물", "설명이 달라요");

        assertEquals("hidden", post.getStatus());
        assertNotNull(post.getModerationReason());
        assertNotNull(post.getModeratedAt());
        assertEquals(3, result.get("reportCount"));
        assertEquals("hidden", result.get("postStatus"));

        List<UserNotification> notifications = captureNotifications();
        assertEquals(1, notifications.size());
        assertEquals("report_hidden", notifications.get(0).getType());
        assertEquals(10L, notifications.get(0).getUserId());
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    @DisplayName("신고가 5건 누적되면 게시글이 삭제되고 위반 횟수 +1, report_deleted 알림이 생성된다")
    void submitReport_deletesPostAtFiveReports() {
        TradePost post = createPost(1L, 10L, "hidden");
        User author = createAuthor(10L, 0, "active");

        when(tradePostRepository.findById(1L)).thenReturn(Optional.of(post));
        when(reportRepository.existsByPostIdAndReporterId(1L, 20L))
                .thenReturn(false);
        when(reportRepository.countByPostId(1L)).thenReturn(5L);
        when(userRepository.findById(10L)).thenReturn(Optional.of(author));

        Map<String, Object> result = reportService.submitReport(
                1L, 20L, "사기 의심 / 허위 매물", null);

        assertEquals("deleted", post.getStatus());
        assertNotNull(post.getModerationReason());
        assertNotNull(post.getModeratedAt());
        assertEquals(1, author.effectiveViolationCount());
        assertEquals("active", author.effectiveAccountStatus());
        assertEquals(5, result.get("reportCount"));
        assertEquals("deleted", result.get("postStatus"));

        List<UserNotification> notifications = captureNotifications();
        assertEquals(1, notifications.size());
        assertEquals("report_deleted", notifications.get(0).getType());
        verify(userRepository).save(author);
    }

    @Test
    @DisplayName("삭제 누적 위반이 3회가 되면 계정이 7일 정지되고 account_suspended 알림이 생성된다")
    void submitReport_suspendsAuthorAtThreeViolations() {
        TradePost post = createPost(1L, 10L, "hidden");
        User author = createAuthor(10L, 2, "active");

        when(tradePostRepository.findById(1L)).thenReturn(Optional.of(post));
        when(reportRepository.existsByPostIdAndReporterId(1L, 20L))
                .thenReturn(false);
        when(reportRepository.countByPostId(1L)).thenReturn(5L);
        when(userRepository.findById(10L)).thenReturn(Optional.of(author));

        reportService.submitReport(1L, 20L, "사기 의심 / 허위 매물", null);

        assertEquals(3, author.effectiveViolationCount());
        assertEquals("suspended", author.effectiveAccountStatus());
        assertNotNull(author.getSuspendedUntil());
        assertTrue(author.getSuspendedUntil().isAfter(LocalDateTime.now()));

        List<UserNotification> notifications = captureNotifications();
        List<String> types = notifications.stream()
                .map(UserNotification::getType)
                .toList();

        assertTrue(types.contains("report_deleted"));
        assertTrue(types.contains("account_suspended"));
        verify(userRepository).save(author);
    }

    @Test
    @DisplayName("삭제 누적 위반이 5회가 되면 계정이 영구 정지되고 account_banned 알림이 생성된다")
    void submitReport_bansAuthorAtFiveViolations() {
        TradePost post = createPost(1L, 10L, "hidden");
        User author = createAuthor(10L, 4, "suspended");

        when(tradePostRepository.findById(1L)).thenReturn(Optional.of(post));
        when(reportRepository.existsByPostIdAndReporterId(1L, 20L))
                .thenReturn(false);
        when(reportRepository.countByPostId(1L)).thenReturn(5L);
        when(userRepository.findById(10L)).thenReturn(Optional.of(author));

        reportService.submitReport(1L, 20L, "사기 의심 / 허위 매물", null);

        assertEquals(5, author.effectiveViolationCount());
        assertEquals("banned", author.effectiveAccountStatus());
        assertNull(author.getSuspendedUntil());

        List<UserNotification> notifications = captureNotifications();
        List<String> types = notifications.stream()
                .map(UserNotification::getType)
                .toList();

        assertTrue(types.contains("report_deleted"));
        assertTrue(types.contains("account_banned"));
        verify(userRepository).save(author);
    }
}
