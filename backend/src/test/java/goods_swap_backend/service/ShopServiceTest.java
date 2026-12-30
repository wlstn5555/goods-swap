package goods_swap_backend.service;

import goods_swap_backend.entity.TradeMatch;
import goods_swap_backend.entity.TradePost;
import goods_swap_backend.entity.User;
import goods_swap_backend.repository.TradeApplicationRepository;
import goods_swap_backend.repository.TradeMatchRepository;
import goods_swap_backend.repository.TradePostRepository;
import goods_swap_backend.repository.UserRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ShopServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private TradePostRepository tradePostRepository;

    @Mock
    private TradeReviewService tradeReviewService;

    @Mock
    private TradeMatchRepository matchRepository;

    @Mock
    private TradeApplicationRepository applicationRepository;

    private ShopService shopService;

    @BeforeEach
    void setUp() {
        TradeCompletionService tradeCompletionService =
                new TradeCompletionService(matchRepository);
        TradeApplicationCountService tradeApplicationCountService =
                new TradeApplicationCountService(applicationRepository);
        AuthorProfileSyncService authorProfileSyncService =
                new AuthorProfileSyncService(userRepository);
        shopService = new ShopService(
                userRepository,
                tradePostRepository,
                tradeReviewService,
                tradeCompletionService,
                tradeApplicationCountService,
                authorProfileSyncService);
    }

    private TradePost createPost(Long postId, String status) {
        TradePost post = new TradePost();
        post.setId(postId);
        post.setUserId(10L);
        post.setAuthorNickname("진두");
        post.setTitle("굿즈 " + postId);
        post.setCategory("chiikawa");
        post.setStatus(status);
        return post;
    }

    private Object[] countRow(Long postId, long count) {
        return new Object[] { postId, count };
    }

    @Test
    @DisplayName("교환터 목록은 교환 완료 게시글을 계속 노출하고 숨김·삭제 게시글만 제외한다")
    void getUserShop_keepsCompletedPostsAndExcludesHiddenDeleted() {
        User user = new User();
        user.setId(10L);
        user.setNickname("진두");
        user.setProfileImage("data:image/png;base64,SHOP");

        TradePost active = createPost(1L, "active");
        TradePost completed = createPost(2L, "active");
        TradePost hidden = createPost(3L, "hidden");

        TradeMatch completedMatch = new TradeMatch();
        completedMatch.setPostId(2L);
        completedMatch.setApplicationId(52L);
        completedMatch.setStatus("completed");

        when(userRepository.findById(10L)).thenReturn(Optional.of(user));
        when(tradePostRepository.findByUserIdOrderByCreatedAtDesc(10L))
                .thenReturn(List.of(active, completed, hidden));
        when(matchRepository.findByPostIdIn(anyList()))
                .thenReturn(List.of(completedMatch));
        when(applicationRepository.countGroupedByPostIds(anyList()))
                .thenReturn(List.<Object[]>of(countRow(1L, 2L), countRow(2L, 1L)));
        when(tradeReviewService.buildReviewSummary(10L))
                .thenReturn(new LinkedHashMap<>());
        when(userRepository.findAllById(List.of(10L)))
                .thenReturn(List.of(user));

        Map<String, Object> shop = shopService.getUserShop(10L);

        @SuppressWarnings("unchecked")
        List<TradePost> posts = (List<TradePost>) shop.get("posts");

        assertEquals(List.of(1L, 2L), posts.stream().map(TradePost::getId).toList());
        assertFalse(posts.get(0).isTradeCompleted());
        assertTrue(posts.get(1).isTradeCompleted());
        assertEquals(2, posts.get(0).getApplicationCount());
        assertEquals(1, posts.get(1).getApplicationCount());
        // 교환터 게시글에도 작성자(교환터 주인)의 최신 프로필 사진이 채워진다
        assertEquals("data:image/png;base64,SHOP", posts.get(0).getAuthorProfileImage());
        assertEquals("data:image/png;base64,SHOP", posts.get(1).getAuthorProfileImage());
    }
}
