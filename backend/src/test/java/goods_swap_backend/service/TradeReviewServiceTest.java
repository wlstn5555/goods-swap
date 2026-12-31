package goods_swap_backend.service;

import goods_swap_backend.entity.TradeReview;
import goods_swap_backend.entity.User;
import goods_swap_backend.repository.TradeApplicationRepository;
import goods_swap_backend.repository.TradeMatchRepository;
import goods_swap_backend.repository.TradePostRepository;
import goods_swap_backend.repository.TradeReviewRepository;
import goods_swap_backend.repository.UserRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TradeReviewServiceTest {

    @Mock
    private TradeReviewRepository reviewRepository;

    @Mock
    private TradeMatchRepository matchRepository;

    @Mock
    private TradePostRepository postRepository;

    @Mock
    private TradeApplicationRepository applicationRepository;

    @Mock
    private UserRepository userRepository;

    private TradeReviewService tradeReviewService;

    @BeforeEach
    void setUp() {
        AuthorProfileSyncService authorProfileSyncService =
                new AuthorProfileSyncService(userRepository);
        tradeReviewService = new TradeReviewService(
                reviewRepository,
                matchRepository,
                postRepository,
                applicationRepository,
                userRepository,
                authorProfileSyncService);
    }

    private TradeReview createReview(Long reviewId, Long reviewerId, String nickname) {
        TradeReview review = new TradeReview();
        review.setId(reviewId);
        review.setMatchId(100L + reviewId);
        review.setPostId(1L);
        review.setReviewerId(reviewerId);
        review.setReviewerNickname(nickname);
        review.setTargetUserId(10L);
        review.setRating(5);
        review.setContent("좋았어요!");
        return review;
    }

    private User createUser(Long userId, String nickname) {
        User user = new User();
        user.setId(userId);
        user.setNickname(nickname);
        return user;
    }

    @Test
    @DisplayName("후기 요약의 후기 목록은 작성자의 최신 닉네임을 한 번의 회원 조회로 채운다")
    void buildReviewSummary_syncsReviewerNicknamesInOneQuery() {
        TradeReview first = createReview(1L, 20L, "예전닉네임1");
        TradeReview second = createReview(2L, 21L, "예전닉네임2");

        when(reviewRepository.findByTargetUserIdOrderByCreatedAtDesc(10L))
                .thenReturn(List.of(first, second));
        when(matchRepository.findByStatus("completed"))
                .thenReturn(List.of());
        when(userRepository.findAllById(List.of(20L, 21L)))
                .thenReturn(List.of(
                        createUser(20L, "진두"),
                        createUser(21L, "아름이")));

        Map<String, Object> summary = tradeReviewService.buildReviewSummary(10L);

        assertEquals("진두", first.getReviewerNickname());
        assertEquals("아름이", second.getReviewerNickname());
        assertEquals(2, summary.get("reviewCount"));

        @SuppressWarnings("unchecked")
        List<TradeReview> reviews = (List<TradeReview>) summary.get("reviews");
        assertSame(first, reviews.get(0));
        assertSame(second, reviews.get(1));
        verify(userRepository, times(1)).findAllById(List.of(20L, 21L));
    }

    @Test
    @DisplayName("후기 작성자가 탈퇴 등으로 없으면 후기에 저장된 스냅샷 닉네임을 유지한다")
    void buildReviewSummary_keepsSnapshotWhenReviewerMissing() {
        TradeReview review = createReview(1L, 30L, "탈퇴닉네임");

        when(reviewRepository.findByTargetUserIdOrderByCreatedAtDesc(10L))
                .thenReturn(List.of(review));
        when(matchRepository.findByStatus("completed"))
                .thenReturn(List.of());
        when(userRepository.findAllById(List.of(30L)))
                .thenReturn(List.of());

        tradeReviewService.buildReviewSummary(10L);

        assertEquals("탈퇴닉네임", review.getReviewerNickname());
    }
}
