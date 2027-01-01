package goods_swap_backend.repository;

import goods_swap_backend.entity.TradeMatch;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface TradeMatchRepository
        extends JpaRepository<TradeMatch, Long> {

    Optional<TradeMatch> findByPostId(Long postId);

    Optional<TradeMatch> findFirstByApplicationIdOrderByCreatedAtDesc(
            Long applicationId);

    boolean existsByPostId(Long postId);

    List<TradeMatch> findByStatus(String status);

    List<TradeMatch> findByPostIdIn(Collection<Long> postIds);

    // 게시글 삭제 시 해당 게시글의 매칭 삭제
    void deleteByPostId(Long postId);
}
