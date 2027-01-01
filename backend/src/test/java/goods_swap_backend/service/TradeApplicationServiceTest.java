package goods_swap_backend.service;

import goods_swap_backend.entity.TradeApplication;
import goods_swap_backend.entity.TradeMatch;
import goods_swap_backend.entity.TradePost;
import goods_swap_backend.entity.User;
import goods_swap_backend.entity.UserNotification;
import goods_swap_backend.repository.TradeApplicationRepository;
import goods_swap_backend.repository.TradeMatchRepository;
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

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TradeApplicationServiceTest {

    @Mock
    private TradeApplicationRepository applicationRepository;

    @Mock
    private TradePostRepository postRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private TradeMatchRepository matchRepository;

    @Mock
    private UserNotificationRepository notificationRepository;

    @Mock
    private AuthorProfileSyncService authorProfileSyncService;

    @InjectMocks
    private TradeApplicationService applicationService;

    private TradePost createPost(Long postId, Long authorId) {
        TradePost post = new TradePost();
        post.setId(postId);
        post.setUserId(authorId);
        post.setAuthorNickname("작성자");
        post.setTitle("치이카와 인형 교환");
        post.setStatus("active");
        return post;
    }

    private User createUser(Long userId, String accountStatus) {
        User user = new User();
        user.setId(userId);
        user.setNickname("신청자");
        user.setAccountStatus(accountStatus);
        return user;
    }

    private TradeApplication createApplication(
            Long applicationId,
            Long postId,
            Long userId,
            String status) {
        TradeApplication application = new TradeApplication();
        application.setId(applicationId);
        application.setPostId(postId);
        application.setUserId(userId);
        application.setNickname("신청자");
        application.setItem("쿠지 A상");
        application.setCondition("미개봉");
        application.setMessage("교환해 주세요!");
        application.setStatus(status);
        return application;
    }

    @Test
    @DisplayName("본인이 작성한 게시글에는 교환을 신청할 수 없다")
    void createApplication_rejectsOwnPost() {
        TradePost post = createPost(1L, 10L);
        when(postRepository.findById(1L)).thenReturn(Optional.of(post));

        TradeApplication request = createApplication(null, null, null, null);

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> applicationService.createApplication(
                        1L, 10L, "작성자", request));

        assertEquals(
                "본인이 작성한 게시글에는 신청할 수 없습니다.",
                exception.getMessage());
        verify(applicationRepository, never()).save(any(TradeApplication.class));
    }

    @Test
    @DisplayName("같은 게시글에 중복으로 신청할 수 없다")
    void createApplication_rejectsDuplicateApplication() {
        TradePost post = createPost(1L, 10L);
        User applicant = createUser(20L, "active");

        when(postRepository.findById(1L)).thenReturn(Optional.of(post));
        when(userRepository.findById(20L)).thenReturn(Optional.of(applicant));
        when(applicationRepository.existsByPostIdAndUserId(1L, 20L))
                .thenReturn(true);

        TradeApplication request = createApplication(null, null, null, null);

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> applicationService.createApplication(
                        1L, 20L, "신청자", request));

        assertEquals("이미 신청한 게시글입니다.", exception.getMessage());
        verify(applicationRepository, never()).save(any(TradeApplication.class));
    }

    @Test
    @DisplayName("이미 교환이 완료된 게시글에는 교환을 신청할 수 없다")
    void createApplication_rejectsCompletedPost() {
        TradePost post = createPost(1L, 10L);

        TradeMatch match = new TradeMatch();
        match.setPostId(1L);
        match.setApplicationId(5L);
        match.setStatus("completed");

        when(postRepository.findById(1L)).thenReturn(Optional.of(post));
        when(matchRepository.findByPostId(1L)).thenReturn(Optional.of(match));

        TradeApplication request = createApplication(null, null, null, null);

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> applicationService.createApplication(
                        1L, 20L, "신청자", request));

        assertEquals("이미 교환이 완료된 게시글입니다.", exception.getMessage());
        verify(applicationRepository, never()).save(any(TradeApplication.class));
    }

    @Test
    @DisplayName("매칭만 된(아직 교환 완료 전) 게시글에는 기존처럼 신청 검증이 진행된다")
    void createApplication_allowsMatchedButNotCompletedPost() {
        TradePost post = createPost(1L, 10L);
        User applicant = createUser(20L, "active");

        TradeMatch match = new TradeMatch();
        match.setPostId(1L);
        match.setApplicationId(5L);
        match.setStatus("matched");

        when(postRepository.findById(1L)).thenReturn(Optional.of(post));
        when(matchRepository.findByPostId(1L)).thenReturn(Optional.of(match));
        when(userRepository.findById(20L)).thenReturn(Optional.of(applicant));
        when(applicationRepository.existsByPostIdAndUserId(1L, 20L))
                .thenReturn(true);

        TradeApplication request = createApplication(null, null, null, null);

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> applicationService.createApplication(
                        1L, 20L, "신청자", request));

        assertEquals("이미 신청한 게시글입니다.", exception.getMessage());
    }

    @Test
    @DisplayName("게시글 작성자가 아니면 신청 목록을 조회할 수 없다")
    void getApplicationsByPost_rejectsNonAuthor() {
        TradePost post = createPost(1L, 10L);
        when(postRepository.findById(1L)).thenReturn(Optional.of(post));

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> applicationService.getApplicationsByPost(1L, 20L));

        assertEquals(
                "게시글 작성자만 신청 목록을 조회할 수 있습니다.",
                exception.getMessage());
        verify(applicationRepository, never())
                .findByPostIdOrderByCreatedAtDesc(1L);
    }

    @Test
    @DisplayName("작성자가 신청을 수락하면 나머지 신청은 자동으로 거절된다")
    void acceptApplication_acceptsSelectedAndRejectsOthers() {
        TradePost post = createPost(1L, 10L);

        TradeApplication first = createApplication(1L, 1L, 20L, "pending");
        TradeApplication second = createApplication(2L, 1L, 21L, "pending");
        TradeApplication third = createApplication(3L, 1L, 22L, "pending");

        when(postRepository.findById(1L)).thenReturn(Optional.of(post));
        when(applicationRepository.findByPostIdOrderByCreatedAtDesc(1L))
                .thenReturn(List.of(first, second, third));

        TradeApplication accepted = applicationService.acceptApplication(
                1L, 2L, 10L);

        assertEquals(2L, accepted.getId());
        assertEquals("accepted", accepted.getStatus());
        assertEquals("rejected", first.getStatus());
        assertEquals("rejected", third.getStatus());
    }

    @Test
    @DisplayName("작성자가 대기 중인 신청을 거절하면 rejected가 되고 신청자에게 알림이 저장된다")
    void rejectApplication_rejectsPendingAndNotifiesApplicant() {
        TradePost post = createPost(1L, 10L);
        TradeApplication application = createApplication(5L, 1L, 20L, "pending");

        when(postRepository.findById(1L)).thenReturn(Optional.of(post));
        when(applicationRepository.findById(5L))
                .thenReturn(Optional.of(application));

        TradeApplication rejected = applicationService.rejectApplication(
                1L, 5L, 10L);

        assertEquals("rejected", rejected.getStatus());

        ArgumentCaptor<UserNotification> captor =
                ArgumentCaptor.forClass(UserNotification.class);
        verify(notificationRepository).save(captor.capture());

        UserNotification notification = captor.getValue();
        assertEquals(20L, notification.getUserId());
        assertEquals("application_rejected", notification.getType());
        assertEquals("교환 신청이 거절되었어요.", notification.getTitle());
        assertTrue(notification.getMessage().contains("치이카와 인형 교환"));
        assertEquals("/product/1", notification.getLink());
        assertFalse(notification.getIsRead());
    }

    @Test
    @DisplayName("이미 수락된 신청은 거절할 수 없다")
    void rejectApplication_rejectsAcceptedApplication() {
        TradePost post = createPost(1L, 10L);
        TradeApplication application = createApplication(5L, 1L, 20L, "accepted");

        when(postRepository.findById(1L)).thenReturn(Optional.of(post));
        when(applicationRepository.findById(5L))
                .thenReturn(Optional.of(application));

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> applicationService.rejectApplication(1L, 5L, 10L));

        assertEquals("이미 처리된 신청입니다.", exception.getMessage());
        assertEquals("accepted", application.getStatus());
        verify(notificationRepository, never()).save(any(UserNotification.class));
    }

    @Test
    @DisplayName("이미 거절된 신청은 다시 거절할 수 없다")
    void rejectApplication_rejectsAlreadyRejectedApplication() {
        TradePost post = createPost(1L, 10L);
        TradeApplication application = createApplication(5L, 1L, 20L, "rejected");

        when(postRepository.findById(1L)).thenReturn(Optional.of(post));
        when(applicationRepository.findById(5L))
                .thenReturn(Optional.of(application));

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> applicationService.rejectApplication(1L, 5L, 10L));

        assertEquals("이미 처리된 신청입니다.", exception.getMessage());
        verify(notificationRepository, never()).save(any(UserNotification.class));
    }

    @Test
    @DisplayName("게시글 작성자가 아니면 신청을 거절할 수 없다")
    void rejectApplication_rejectsNonAuthor() {
        TradePost post = createPost(1L, 10L);

        when(postRepository.findById(1L)).thenReturn(Optional.of(post));

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> applicationService.rejectApplication(1L, 5L, 20L));

        assertEquals(
                "게시글 작성자만 신청을 거절할 수 있습니다.",
                exception.getMessage());
        verify(applicationRepository, never()).findById(5L);
        verify(notificationRepository, never()).save(any(UserNotification.class));
    }

    @Test
    @DisplayName("알림 저장에 실패해도 신청 거절은 그대로 처리된다")
    void rejectApplication_keepsRejectionWhenNotificationFails() {
        TradePost post = createPost(1L, 10L);
        TradeApplication application = createApplication(5L, 1L, 20L, "pending");

        when(postRepository.findById(1L)).thenReturn(Optional.of(post));
        when(applicationRepository.findById(5L))
                .thenReturn(Optional.of(application));
        when(notificationRepository.save(any(UserNotification.class)))
                .thenThrow(new RuntimeException("알림 저장 실패"));

        TradeApplication rejected = applicationService.rejectApplication(
                1L, 5L, 10L);

        assertEquals("rejected", rejected.getStatus());
    }

    @Test
    @DisplayName("게시글 신청 목록을 조회하면 신청자 최신 프로필 동기화를 한 번 호출한다")
    void getApplicationsByPost_syncsApplicantProfiles() {
        TradePost post = createPost(1L, 10L);
        TradeApplication first = createApplication(1L, 1L, 20L, "pending");
        TradeApplication second = createApplication(2L, 1L, 21L, "pending");

        when(postRepository.findById(1L)).thenReturn(Optional.of(post));
        when(applicationRepository.findByPostIdOrderByCreatedAtDesc(1L))
                .thenReturn(List.of(first, second));

        List<TradeApplication> result = applicationService
                .getApplicationsByPost(1L, 10L);

        assertEquals(List.of(first, second), result);
        verify(authorProfileSyncService, times(1))
                .syncApplicantProfiles(List.of(first, second));
    }

    @Test
    @DisplayName("내 신청 목록을 조회하면 신청자 최신 프로필 동기화를 한 번 호출한다")
    void getApplicationsByUser_syncsApplicantProfiles() {
        TradeApplication application = createApplication(1L, 1L, 20L, "pending");

        when(applicationRepository.findByUserIdOrderByCreatedAtDesc(20L))
                .thenReturn(List.of(application));

        List<TradeApplication> result = applicationService
                .getApplicationsByUser(20L);

        assertEquals(List.of(application), result);
        verify(authorProfileSyncService, times(1))
                .syncApplicantProfiles(List.of(application));
    }

    @Test
    @DisplayName("채팅방 신청 정보를 조회하면 신청자 최신 프로필 동기화를 호출한다")
    void getApplicationForChat_syncsApplicantProfile() {
        TradePost post = createPost(1L, 10L);
        TradeApplication application = createApplication(5L, 1L, 20L, "accepted");

        when(applicationRepository.findById(5L))
                .thenReturn(Optional.of(application));
        when(postRepository.findById(1L)).thenReturn(Optional.of(post));

        TradeApplication result = applicationService
                .getApplicationForChat(5L, 10L);

        assertEquals(application, result);
        verify(authorProfileSyncService, times(1))
                .syncApplicantProfile(application);
    }

    @Test
    @DisplayName("취소된 매칭의 신청도 채팅 화면에서 취소 안내를 위해 조회할 수 있다")
    void getApplicationForChat_allowsCancelledApplication() {
        TradePost post = createPost(1L, 10L);
        TradeApplication application = createApplication(5L, 1L, 20L, "cancelled");

        when(applicationRepository.findById(5L))
                .thenReturn(Optional.of(application));
        when(postRepository.findById(1L)).thenReturn(Optional.of(post));

        TradeApplication result = applicationService
                .getApplicationForChat(5L, 20L);

        assertEquals(application, result);
        verify(authorProfileSyncService, times(1))
                .syncApplicantProfile(application);
    }

    @Test
    @DisplayName("거절된 신청은 채팅 화면에서 조회할 수 없다")
    void getApplicationForChat_rejectsRejectedApplication() {
        TradePost post = createPost(1L, 10L);
        TradeApplication application = createApplication(5L, 1L, 20L, "rejected");

        when(applicationRepository.findById(5L))
                .thenReturn(Optional.of(application));
        when(postRepository.findById(1L)).thenReturn(Optional.of(post));

        IllegalArgumentException error = assertThrows(
                IllegalArgumentException.class,
                () -> applicationService.getApplicationForChat(5L, 20L));

        assertEquals(
                "매칭이 완료된 신청만 채팅할 수 있습니다.",
                error.getMessage());
    }

    @Test
    @DisplayName("작성자가 새 신청을 수락해도 이전에 취소된 매칭의 신청은 매칭 취소됨 상태를 유지한다")
    void acceptApplication_keepsCancelledApplicationStatus() {
        TradePost post = createPost(1L, 10L);

        TradeApplication cancelled = createApplication(1L, 1L, 20L, "cancelled");
        TradeApplication selected = createApplication(2L, 1L, 21L, "pending");
        TradeApplication pending = createApplication(3L, 1L, 22L, "pending");

        when(postRepository.findById(1L)).thenReturn(Optional.of(post));
        when(applicationRepository.findByPostIdOrderByCreatedAtDesc(1L))
                .thenReturn(List.of(cancelled, selected, pending));

        TradeApplication accepted = applicationService.acceptApplication(
                1L, 2L, 10L);

        assertEquals(2L, accepted.getId());
        assertEquals("accepted", accepted.getStatus());
        assertEquals("cancelled", cancelled.getStatus());
        assertEquals("rejected", pending.getStatus());
    }
}
