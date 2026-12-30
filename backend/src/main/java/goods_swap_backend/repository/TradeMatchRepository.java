package goods_swap_backend.repository;

import goods_swap_backend.entity.TradeMatch;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface TradeMatchRepository
        extends JpaRepository<TradeMatch, Long> {

    Optional<TradeMatch> findByPostId(Long postId);

    boolean existsByPostId(Long postId);

    List<TradeMatch> findByStatus(String status);

    // 거래 완료 시각이 지정 시각 이전인 완료 매칭 목록
    List<TradeMatch> findByStatusAndCompletedAtBefore(
            String status,
            LocalDateTime cutoff);
}
