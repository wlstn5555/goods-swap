package goods_swap_backend.service;

import goods_swap_backend.entity.TradeApplication;
import goods_swap_backend.entity.TradeMatch;
import goods_swap_backend.entity.TradePost;
import goods_swap_backend.entity.UserNotification;
import goods_swap_backend.repository.TradeApplicationRepository;
import goods_swap_backend.repository.TradeMatchRepository;
import goods_swap_backend.repository.TradePostRepository;
import goods_swap_backend.repository.UserNotificationRepository;
import goods_swap_backend.repository.UserRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TradeMatchServiceTest {

    private static final Long MATCH_ID = 3L;
    private static final Long OWNER_ID = 10L;
    private static final Long APPLICANT_ID = 20L;

    @Mock
    private TradeMatchRepository matchRepository;

    @Mock
    private TradeApplicationRepository applicationRepository;

    @Mock
    private TradePostRepository postRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private UserNotificationRepository notificationRepository;

    @InjectMocks
    private TradeMatchService matchService;

    private TradePost post;
    private TradeApplication application;
    private TradeMatch match;

    @BeforeEach
    void setUp() {
        post = new TradePost();
        post.setId(1L);
        post.setUserId(OWNER_ID);
        post.setStatus("active");

        application = new TradeApplication();
        application.setId(5L);
        application.setPostId(1L);
        application.setUserId(APPLICANT_ID);
        application.setStatus("accepted");

        match = new TradeMatch();
        match.setPostId(1L);
        match.setApplicationId(5L);
        match.setStatus(TradeMatch.STATUS_MATCHED);

        lenient().when(matchRepository.findById(MATCH_ID))
                .thenReturn(Optional.of(match));
        lenient().when(postRepository.findById(1L))
                .thenReturn(Optional.of(post));
        lenient().when(applicationRepository.findById(5L))
                .thenReturn(Optional.of(application));
        lenient().when(matchRepository.save(any(TradeMatch.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
    }

    @Test
    @DisplayName("한쪽만 교환 완료를 누르면 운송장 없이도 그쪽 완료만 기록되고 거래는 아직 완료되지 않는다")
    void completeMatch_firstSideOnlyWaitsForPartner() {
        TradeMatch result = matchService.completeMatch(MATCH_ID, OWNER_ID);

        assertEquals(TradeMatch.STATUS_OWNER_DONE, result.getStatus());
        assertFalse(result.hasCompleted(), "한쪽만 눌렀을 때는 거래가 완료되지 않는다");
        assertNull(result.getCompletedAt(), "완료 시각은 양쪽 모두 눌렀을 때만 기록한다");
    }

    @Test
    @DisplayName("작성자에 이어 신청자가 교환 완료를 누르면 양쪽 완료로 거래가 완료된다")
    void completeMatch_bothSidesCompleteTrade() {
        matchService.completeMatch(MATCH_ID, OWNER_ID);

        TradeMatch result = matchService.completeMatch(MATCH_ID, APPLICANT_ID);

        assertTrue(result.hasCompleted());
        assertEquals(TradeMatch.STATUS_COMPLETED, result.getStatus());
        assertNotNull(result.getCompletedAt());
        assertEquals("active", post.getStatus(), "게시글 운영 상태는 바뀌지 않는다");
        verify(postRepository, never()).delete(any(TradePost.class));
        verify(postRepository, never()).save(any(TradePost.class));
    }

    @Test
    @DisplayName("신청자가 먼저 눌러도 작성자가 이어 누르면 거래가 완료된다")
    void completeMatch_applicantFirstThenOwner() {
        TradeMatch first = matchService.completeMatch(MATCH_ID, APPLICANT_ID);

        assertEquals(TradeMatch.STATUS_APPLICANT_DONE, first.getStatus());
        assertFalse(first.hasCompleted());

        TradeMatch result = matchService.completeMatch(MATCH_ID, OWNER_ID);

        assertTrue(result.hasCompleted());
        assertEquals(TradeMatch.STATUS_COMPLETED, result.getStatus());
        assertNotNull(result.getCompletedAt());
    }

    @Test
    @DisplayName("같은 사람이 교환 완료를 다시 눌러도 상태는 그대로다")
    void completeMatch_sameSideTwiceKeepsStatus() {
        matchService.completeMatch(MATCH_ID, OWNER_ID);

        TradeMatch result = matchService.completeMatch(MATCH_ID, OWNER_ID);

        assertEquals(TradeMatch.STATUS_OWNER_DONE, result.getStatus());
        assertFalse(result.hasCompleted());
    }

    @Test
    @DisplayName("교환 당사자가 아니면 교환 완료를 누를 수 없다")
    void completeMatch_nonParticipantIsRejected() {
        IllegalArgumentException error = assertThrows(
                IllegalArgumentException.class,
                () -> matchService.completeMatch(MATCH_ID, 99L));

        assertEquals(
                "매칭된 거래 당사자만 거래 완료 처리할 수 있습니다.",
                error.getMessage());
        assertEquals(TradeMatch.STATUS_MATCHED, match.getStatus());
        verify(matchRepository, never()).save(any(TradeMatch.class));
    }

    @Test
    @DisplayName("매칭 후 1시간이 지나지 않으면 글 작성자도 매칭을 취소할 수 없다")
    void cancelMatch_rejectedBeforeOneHour() {
        match.setCreatedAt(LocalDateTime.now().minusMinutes(30));

        IllegalStateException error = assertThrows(
                IllegalStateException.class,
                () -> matchService.cancelMatch(MATCH_ID, OWNER_ID));

        assertTrue(error.getMessage().contains("1시간이 지나야"));
        assertTrue(error.getMessage().contains("약 30분 후에"));
        assertEquals(TradeMatch.STATUS_MATCHED, match.getStatus());
        assertEquals(TradeApplication.STATUS_ACCEPTED, application.getStatus());
        verify(matchRepository, never()).save(any(TradeMatch.class));
        verify(notificationRepository, never())
                .save(any(UserNotification.class));
    }

    @Test
    @DisplayName("매칭된 신청인은 매칭을 취소할 수 없다")
    void cancelMatch_applicantIsRejected() {
        match.setCreatedAt(LocalDateTime.now().minusHours(2));

        IllegalArgumentException error = assertThrows(
                IllegalArgumentException.class,
                () -> matchService.cancelMatch(MATCH_ID, APPLICANT_ID));

        assertEquals(
                "게시글 작성자만 매칭을 취소할 수 있습니다.",
                error.getMessage());
        assertEquals(TradeMatch.STATUS_MATCHED, match.getStatus());
        assertEquals(TradeApplication.STATUS_ACCEPTED, application.getStatus());
        verify(matchRepository, never()).save(any(TradeMatch.class));
        verify(notificationRepository, never())
                .save(any(UserNotification.class));
    }

    @Test
    @DisplayName("제3자는 매칭을 취소할 수 없다")
    void cancelMatch_thirdPartyIsRejected() {
        match.setCreatedAt(LocalDateTime.now().minusHours(2));

        IllegalArgumentException error = assertThrows(
                IllegalArgumentException.class,
                () -> matchService.cancelMatch(MATCH_ID, 99L));

        assertEquals(
                "게시글 작성자만 매칭을 취소할 수 있습니다.",
                error.getMessage());
        verify(matchRepository, never()).save(any(TradeMatch.class));
        verify(notificationRepository, never())
                .save(any(UserNotification.class));
    }

    @Test
    @DisplayName("이미 거래가 완료된 매칭은 취소할 수 없다")
    void cancelMatch_completedIsRejected() {
        match.setStatus(TradeMatch.STATUS_COMPLETED);
        match.setCreatedAt(LocalDateTime.now().minusHours(2));

        IllegalStateException error = assertThrows(
                IllegalStateException.class,
                () -> matchService.cancelMatch(MATCH_ID, OWNER_ID));

        assertEquals(
                "이미 거래가 완료된 매칭은 취소할 수 없습니다.",
                error.getMessage());
        assertEquals(TradeMatch.STATUS_COMPLETED, match.getStatus());
        verify(matchRepository, never()).save(any(TradeMatch.class));
        verify(notificationRepository, never())
                .save(any(UserNotification.class));
    }

    @Test
    @DisplayName("한쪽이 이미 교환 완료를 누른 매칭은 취소할 수 없다")
    void cancelMatch_partiallyCompletedIsRejected() {
        match.setStatus(TradeMatch.STATUS_OWNER_DONE);
        match.setCreatedAt(LocalDateTime.now().minusHours(2));

        IllegalStateException error = assertThrows(
                IllegalStateException.class,
                () -> matchService.cancelMatch(MATCH_ID, OWNER_ID));

        assertEquals(
                "한쪽이 이미 교환 완료를 눌러 매칭을 취소할 수 없습니다.",
                error.getMessage());
        assertEquals(TradeMatch.STATUS_OWNER_DONE, match.getStatus());
        verify(matchRepository, never()).save(any(TradeMatch.class));
    }

    @Test
    @DisplayName("매칭 후 1시간이 지나면 글 작성자가 취소할 수 있고 신청 상태 정리·알림 저장·게시글 유지가 이루어진다")
    void cancelMatch_ownerCancelsAfterOneHour() {
        post.setTitle("치이카와 인형 교환");
        match.setCreatedAt(LocalDateTime.now().minusHours(1).minusMinutes(1));

        TradeMatch result = matchService.cancelMatch(MATCH_ID, OWNER_ID);

        assertEquals(TradeMatch.STATUS_CANCELLED, result.getStatus());
        assertEquals(TradeMatch.STATUS_CANCELLED, match.getStatus());
        assertEquals(TradeApplication.STATUS_CANCELLED, application.getStatus());
        assertEquals("active", post.getStatus(), "게시글은 active로 유지된다");
        verify(postRepository, never()).save(any(TradePost.class));

        ArgumentCaptor<UserNotification> captor =
                ArgumentCaptor.forClass(UserNotification.class);
        verify(notificationRepository).save(captor.capture());

        UserNotification notification = captor.getValue();
        assertEquals(APPLICANT_ID, notification.getUserId());
        assertEquals("match_cancelled", notification.getType());
        assertEquals("매칭이 취소되었어요.", notification.getTitle());
        assertTrue(notification.getMessage().contains("치이카와 인형 교환"));
        assertTrue(notification.getMessage().contains("1시간"));
        assertEquals("/product/1", notification.getLink());
        assertFalse(notification.getIsRead());
    }

    @Test
    @DisplayName("이미 취소된 매칭을 다시 취소해도 상태는 그대로이고 알림도 중복 저장되지 않는다")
    void cancelMatch_alreadyCancelledIsIdempotent() {
        match.setStatus(TradeMatch.STATUS_CANCELLED);
        application.setStatus(TradeApplication.STATUS_CANCELLED);

        TradeMatch result = matchService.cancelMatch(MATCH_ID, OWNER_ID);

        assertEquals(TradeMatch.STATUS_CANCELLED, result.getStatus());
        verify(matchRepository, never()).save(any(TradeMatch.class));
        verify(notificationRepository, never())
                .save(any(UserNotification.class));
    }

    @Test
    @DisplayName("알림 저장에 실패해도 매칭 취소는 그대로 처리된다")
    void cancelMatch_keepsCancellationWhenNotificationFails() {
        match.setCreatedAt(LocalDateTime.now().minusHours(2));
        when(notificationRepository.save(any(UserNotification.class)))
                .thenThrow(new RuntimeException("알림 저장 실패"));

        TradeMatch result = matchService.cancelMatch(MATCH_ID, OWNER_ID);

        assertEquals(TradeMatch.STATUS_CANCELLED, result.getStatus());
        assertEquals(TradeApplication.STATUS_CANCELLED, application.getStatus());
    }

    @Test
    @DisplayName("매칭이 취소된 게시글은 다른 대기 신청자를 다시 수락할 수 있고 취소된 매칭 행을 새 매칭으로 재사용한다")
    void confirmMatch_afterCancellationReusesCancelledMatch() {
        match.setStatus(TradeMatch.STATUS_CANCELLED);
        match.setCompletedAt(LocalDateTime.now().minusHours(2));
        match.setOwnerTrackingCarrier("CJ대한통운");
        match.setOwnerTrackingNumber("1111");
        match.setApplicantTrackingCarrier("한진택배");
        match.setApplicantTrackingNumber("2222");
        match.setCreatedAt(LocalDateTime.now().minusHours(2));

        TradeApplication cancelledApplication = new TradeApplication();
        cancelledApplication.setId(5L);
        cancelledApplication.setPostId(1L);
        cancelledApplication.setUserId(APPLICANT_ID);
        cancelledApplication.setStatus(TradeApplication.STATUS_CANCELLED);

        TradeApplication newApplication = new TradeApplication();
        newApplication.setId(6L);
        newApplication.setPostId(1L);
        newApplication.setUserId(21L);
        newApplication.setStatus(TradeApplication.STATUS_PENDING);

        TradeApplication otherPending = new TradeApplication();
        otherPending.setId(7L);
        otherPending.setPostId(1L);
        otherPending.setUserId(22L);
        otherPending.setStatus(TradeApplication.STATUS_PENDING);

        when(matchRepository.findByPostId(1L)).thenReturn(Optional.of(match));
        when(applicationRepository.findById(6L))
                .thenReturn(Optional.of(newApplication));
        when(applicationRepository.findByPostIdOrderByCreatedAtDesc(1L))
                .thenReturn(List.of(
                        otherPending,
                        newApplication,
                        cancelledApplication));

        TradeMatch result = matchService.confirmMatch(1L, 6L, OWNER_ID);

        assertSame(
                match,
                result,
                "post_id 유니크 제약 때문에 취소된 매칭 행을 새 매칭으로 재사용한다");
        assertEquals(6L, result.getApplicationId());
        assertEquals(TradeMatch.STATUS_MATCHED, result.getStatus());
        assertNull(result.getCompletedAt());
        assertNull(result.getOwnerTrackingCarrier());
        assertNull(result.getOwnerTrackingNumber());
        assertNull(result.getApplicantTrackingCarrier());
        assertNull(result.getApplicantTrackingNumber());
        assertNotNull(result.getCreatedAt());
        assertTrue(
                result.getCreatedAt()
                        .isAfter(LocalDateTime.now().minusMinutes(1)),
                "새 매칭 시각으로 다시 기록된다");
        assertEquals(
                TradeApplication.STATUS_ACCEPTED,
                newApplication.getStatus());
        assertEquals(
                TradeApplication.STATUS_CANCELLED,
                cancelledApplication.getStatus(),
                "이전에 취소된 신청은 '매칭 취소됨' 표시를 유지한다");
        assertEquals(
                TradeApplication.STATUS_REJECTED,
                otherPending.getStatus());
        verify(matchRepository, times(1)).save(match);
    }

    @Test
    @DisplayName("취소된 매칭은 교환 완료 처리할 수 없다")
    void completeMatch_cancelledMatchIsRejected() {
        match.setStatus(TradeMatch.STATUS_CANCELLED);

        IllegalStateException error = assertThrows(
                IllegalStateException.class,
                () -> matchService.completeMatch(MATCH_ID, OWNER_ID));

        assertEquals(
                "취소된 매칭은 교환 완료 처리할 수 없습니다.",
                error.getMessage());
        assertEquals(TradeMatch.STATUS_CANCELLED, match.getStatus());
        verify(matchRepository, never()).save(any(TradeMatch.class));
    }

    @Test
    @DisplayName("취소된 매칭에는 운송장 정보를 입력할 수 없다")
    void updateTracking_cancelledMatchIsRejected() {
        match.setStatus(TradeMatch.STATUS_CANCELLED);

        IllegalStateException error = assertThrows(
                IllegalStateException.class,
                () -> matchService.updateTracking(
                        MATCH_ID,
                        OWNER_ID,
                        "CJ대한통운",
                        "1234"));

        assertEquals(
                "취소된 매칭에는 운송장 정보를 입력할 수 없습니다.",
                error.getMessage());
        assertNull(match.getOwnerTrackingNumber());
        verify(matchRepository, never()).save(any(TradeMatch.class));
    }

    @Test
    @DisplayName("취소되지 않은 매칭이 있는 게시글에는 다시 매칭을 확정할 수 없다")
    void confirmMatch_rejectedWhenActiveMatchExists() {
        when(matchRepository.findByPostId(1L)).thenReturn(Optional.of(match));

        IllegalStateException error = assertThrows(
                IllegalStateException.class,
                () -> matchService.confirmMatch(1L, 6L, OWNER_ID));

        assertEquals("이미 매칭이 완료된 게시글입니다.", error.getMessage());
        verify(matchRepository, never()).save(any(TradeMatch.class));
    }
}
