
package goods_swap_backend.repository;

import goods_swap_backend.entity.TradeApplication;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TradeApplicationRepository
        extends JpaRepository<TradeApplication, Long> {

    // 특정 게시글의 신청 목록
    List<TradeApplication> findByPostIdOrderByCreatedAtDesc(Long postId);

    // 특정 사용자가 신청한 목록
    List<TradeApplication> findByUserIdOrderByCreatedAtDesc(Long userId);

    // 특정 게시글에 신청했는지 확인
    boolean existsByPostIdAndUserId(Long postId, Long userId);

    // 특정 게시글의 신청 개수
    long countByPostId(Long postId);
}
