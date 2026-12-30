package goods_swap_backend.service;

import goods_swap_backend.entity.TradePost;
import goods_swap_backend.repository.TradeApplicationRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

// 게시글 응답의 applicationCount(실제 DB 신청 건수)를 채운다.
// 기존 공개 count API(GET /api/applications/post/{postId}/count)와 동일한 기준으로 집계하며,
// 목록은 한 번의 GROUP BY 조회로 N+1 없이 채운다.
@Service
public class TradeApplicationCountService {

    private final TradeApplicationRepository applicationRepository;

    public TradeApplicationCountService(TradeApplicationRepository applicationRepository) {
        this.applicationRepository = applicationRepository;
    }

    // 게시글 단건의 신청 건수를 채운다.
    @Transactional(readOnly = true)
    public void markApplicationCount(TradePost post) {
        if (post == null || post.getId() == null) {
            return;
        }

        post.setApplicationCount((int) applicationRepository.countByPostId(post.getId()));
    }

    // 게시글 목록의 신청 건수를 한 번의 조회로 채운다.
    @Transactional(readOnly = true)
    public void markApplicationCounts(List<TradePost> posts) {
        if (posts == null || posts.isEmpty()) {
            return;
        }

        List<Long> postIds = posts.stream()
                .map(TradePost::getId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();

        if (postIds.isEmpty()) {
            return;
        }

        Map<Long, Integer> countsByPostId = new HashMap<>();

        List<Object[]> rows = applicationRepository.countGroupedByPostIds(postIds);

        if (rows != null) {
            for (Object[] row : rows) {
                if (row == null || row.length < 2 || row[0] == null || row[1] == null) {
                    continue;
                }

                Long postId = ((Number) row[0]).longValue();
                int count = ((Number) row[1]).intValue();

                countsByPostId.put(postId, count);
            }
        }

        for (TradePost post : posts) {
            int count = post.getId() == null
                    ? 0
                    : countsByPostId.getOrDefault(post.getId(), 0);

            post.setApplicationCount(count);
        }
    }
}
