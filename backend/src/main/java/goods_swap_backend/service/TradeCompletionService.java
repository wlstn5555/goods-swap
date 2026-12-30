package goods_swap_backend.service;

import goods_swap_backend.entity.TradeMatch;
import goods_swap_backend.entity.TradePost;
import goods_swap_backend.repository.TradeMatchRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

// 교환 완료(trade_matches.status = "completed") 여부를 게시글 응답의 tradeCompleted 값에 채운다.
// 게시글 운영 상태(status: active/hidden/deleted)는 그대로 두며, 숨김·삭제 판단에는 쓰지 않는다.
@Service
public class TradeCompletionService {

    private final TradeMatchRepository matchRepository;

    public TradeCompletionService(TradeMatchRepository matchRepository) {
        this.matchRepository = matchRepository;
    }

    // 게시글 단건의 교환 완료 여부를 채운다.
    @Transactional(readOnly = true)
    public void markCompleted(TradePost post) {
        if (post == null || post.getId() == null) {
            return;
        }

        boolean completed = matchRepository.findByPostId(post.getId())
                .map(TradeMatch::hasCompleted)
                .orElse(false);

        post.setTradeCompleted(completed);
    }

    // 게시글 목록의 교환 완료 여부를 한 번의 조회로 채운다.
    @Transactional(readOnly = true)
    public void markCompleted(List<TradePost> posts) {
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

        Set<Long> completedPostIds = matchRepository.findByPostIdIn(postIds)
                .stream()
                .filter(TradeMatch::hasCompleted)
                .map(TradeMatch::getPostId)
                .collect(Collectors.toSet());

        for (TradePost post : posts) {
            post.setTradeCompleted(
                    post.getId() != null && completedPostIds.contains(post.getId()));
        }
    }

    // 게시글의 교환 완료 여부 단건 조회
    @Transactional(readOnly = true)
    public boolean isCompleted(Long postId) {
        if (postId == null) {
            return false;
        }

        return matchRepository.findByPostId(postId)
                .map(TradeMatch::hasCompleted)
                .orElse(false);
    }
}
