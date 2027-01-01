
package goods_swap_backend.repository;

import goods_swap_backend.entity.TradeApplication;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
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

    // 게시글 삭제 시 채팅 메시지 정리용: 해당 게시글 신청 id 목록
    @Query("SELECT a.id FROM TradeApplication a WHERE a.postId = :postId")
    List<Long> findIdsByPostId(@Param("postId") Long postId);

    // 게시글 삭제 시 해당 게시글의 신청 전체 삭제
    void deleteByPostId(Long postId);

    // 여러 게시글의 신청 건수를 한 번의 GROUP BY 조회로 집계한다. (목록 조회 N+1 방지)
    // 각 행은 [postId(Long), 신청 건수(Long)] 이다.
    // 기존 countByPostId(공개 count API)와 동일한 기준으로, 신청 상태(pending/accepted/rejected)와
    // 무관하게 해당 게시글의 전체 신청 행 수를 센다.
    @Query("SELECT a.postId, COUNT(a) "
            + "FROM TradeApplication a "
            + "WHERE a.postId IN :postIds "
            + "GROUP BY a.postId")
    List<Object[]> countGroupedByPostIds(@Param("postIds") Collection<Long> postIds);
}
