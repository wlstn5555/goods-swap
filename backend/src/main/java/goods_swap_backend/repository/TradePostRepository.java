
package goods_swap_backend.repository;

import goods_swap_backend.entity.TradePost;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TradePostRepository extends JpaRepository<TradePost, Long> {

    // 특정 회원의 게시글 조회
    List<TradePost> findByUserIdOrderByCreatedAtDesc(Long userId);

    // 카테고리별 게시글 조회
    List<TradePost> findByCategoryOrderByCreatedAtDesc(String category);

    // 최신 게시글 전체 조회
    List<TradePost> findAllByOrderByCreatedAtDesc();
}
