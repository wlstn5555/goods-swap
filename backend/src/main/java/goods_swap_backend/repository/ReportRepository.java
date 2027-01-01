
package goods_swap_backend.repository;

import goods_swap_backend.entity.Report;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ReportRepository extends JpaRepository<Report, Long> {

    // 같은 사용자가 같은 게시글을 이미 신고했는지 확인
    boolean existsByPostIdAndReporterId(Long postId, Long reporterId);

    // 게시글의 신고 누적 건수
    long countByPostId(Long postId);

    // 게시글의 신고 내역 (최신순)
    List<Report> findByPostIdOrderByCreatedAtDesc(Long postId);

    // 게시글 삭제 시 해당 게시글의 신고 내역 삭제
    void deleteByPostId(Long postId);
}
