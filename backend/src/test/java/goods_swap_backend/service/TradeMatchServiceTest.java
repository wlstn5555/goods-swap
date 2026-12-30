package goods_swap_backend.service;

import goods_swap_backend.entity.TradeApplication;
import goods_swap_backend.entity.TradeMatch;
import goods_swap_backend.entity.TradePost;
import goods_swap_backend.repository.TradeApplicationRepository;
import goods_swap_backend.repository.TradeMatchRepository;
import goods_swap_backend.repository.TradePostRepository;
import goods_swap_backend.repository.UserRepository;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TradeMatchServiceTest {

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

    @Test
    @DisplayName("거래 완료 처리해도 게시글은 삭제·숨김 없이 active 상태로 남는다")
    void completeMatch_keepsPostActiveAndVisible() {
        TradePost post = new TradePost();
        post.setId(1L);
        post.setUserId(10L);
        post.setStatus("active");

        TradeApplication application = new TradeApplication();
        application.setId(5L);
        application.setPostId(1L);
        application.setUserId(20L);
        application.setStatus("accepted");

        TradeMatch match = new TradeMatch();
        match.setPostId(1L);
        match.setApplicationId(5L);
        match.setStatus("matched");

        when(matchRepository.findById(3L)).thenReturn(Optional.of(match));
        when(postRepository.findById(1L)).thenReturn(Optional.of(post));
        when(applicationRepository.findById(5L)).thenReturn(Optional.of(application));
        when(matchRepository.save(any(TradeMatch.class))).thenReturn(match);

        TradeMatch result = matchService.completeMatch(3L, 10L);

        assertTrue(result.hasCompleted());
        assertEquals("completed", result.getStatus());
        assertNotNull(result.getCompletedAt());
        assertEquals("active", post.getStatus(), "게시글 운영 상태는 바뀌지 않는다");
        verify(postRepository, never()).delete(any(TradePost.class));
        verify(postRepository, never()).save(any(TradePost.class));
    }
}
