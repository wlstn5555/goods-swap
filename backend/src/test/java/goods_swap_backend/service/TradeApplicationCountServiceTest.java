package goods_swap_backend.service;

import goods_swap_backend.entity.TradePost;
import goods_swap_backend.repository.TradeApplicationRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TradeApplicationCountServiceTest {

    @Mock
    private TradeApplicationRepository applicationRepository;

    private TradeApplicationCountService applicationCountService;

    @BeforeEach
    void setUp() {
        applicationCountService =
                new TradeApplicationCountService(applicationRepository);
    }

    private TradePost createPost(Long postId) {
        TradePost post = new TradePost();
        post.setId(postId);
        post.setTitle("굿즈 " + postId);
        return post;
    }

    private Object[] countRow(Long postId, long count) {
        return new Object[] { postId, count };
    }

    @Test
    @DisplayName("목록의 신청 건수는 한 번의 GROUP BY 조회로 채우고, 신청이 없는 글은 0으로 채운다")
    void markApplicationCounts_usesSingleBatchQuery() {
        TradePost first = createPost(1L);
        TradePost second = createPost(2L);
        TradePost third = createPost(3L);

        when(applicationRepository.countGroupedByPostIds(List.of(1L, 2L, 3L)))
                .thenReturn(List.<Object[]>of(countRow(1L, 2L), countRow(3L, 1L)));

        applicationCountService.markApplicationCounts(List.of(first, second, third));

        assertEquals(2, first.getApplicationCount());
        assertEquals(0, second.getApplicationCount());
        assertEquals(1, third.getApplicationCount());
        verify(applicationRepository, times(1)).countGroupedByPostIds(anyList());
        verify(applicationRepository, never()).countByPostId(anyLong());
    }

    @Test
    @DisplayName("단건 신청 건수는 기존 공개 count API와 같은 countByPostId로 집계한다")
    void markApplicationCount_usesSameCriteriaAsCountApi() {
        TradePost post = createPost(5L);

        when(applicationRepository.countByPostId(5L)).thenReturn(4L);

        applicationCountService.markApplicationCount(post);

        assertEquals(4, post.getApplicationCount());
        verify(applicationRepository, times(1)).countByPostId(5L);
    }

    @Test
    @DisplayName("빈 목록이나 id가 없는 게시글은 조회하지 않고 0으로 둔다")
    void markApplicationCounts_handlesEmptyPosts() {
        applicationCountService.markApplicationCounts(List.of());

        verify(applicationRepository, never()).countGroupedByPostIds(anyList());
        verify(applicationRepository, never()).countByPostId(anyLong());
    }
}
