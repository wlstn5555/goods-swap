package goods_swap_backend.service;

import goods_swap_backend.entity.TradeApplication;
import goods_swap_backend.entity.TradeMatch;
import goods_swap_backend.entity.TradePost;
import goods_swap_backend.repository.TradeApplicationRepository;
import goods_swap_backend.repository.TradeMatchRepository;
import goods_swap_backend.repository.TradePostRepository;
import goods_swap_backend.repository.UserRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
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

        when(matchRepository.findById(MATCH_ID)).thenReturn(Optional.of(match));
        when(postRepository.findById(1L)).thenReturn(Optional.of(post));
        when(applicationRepository.findById(5L))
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
}
