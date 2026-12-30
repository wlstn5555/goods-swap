package goods_swap_backend.repository;

import goods_swap_backend.entity.TradeMatch;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface TradeMatchRepository
        extends JpaRepository<TradeMatch, Long> {

    Optional<TradeMatch> findByPostId(Long postId);

    boolean existsByPostId(Long postId);
}