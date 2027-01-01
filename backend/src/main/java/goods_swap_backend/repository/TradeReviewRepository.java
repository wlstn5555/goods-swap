package goods_swap_backend.repository;

import goods_swap_backend.entity.TradeReview;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TradeReviewRepository
        extends JpaRepository<TradeReview, Long> {

    boolean existsByMatchIdAndReviewerId(Long matchId, Long reviewerId);

    Optional<TradeReview> findByMatchIdAndReviewerId(
            Long matchId,
            Long reviewerId);

    List<TradeReview> findByTargetUserIdOrderByCreatedAtDesc(
            Long targetUserId);

    List<TradeReview> findByMatchId(Long matchId);

    long countByTargetUserId(Long targetUserId);

    // 게시글 삭제 시 해당 게시글의 후기 삭제
    void deleteByPostId(Long postId);
}
