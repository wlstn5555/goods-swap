
package goods_swap_backend.repository;

import goods_swap_backend.entity.KeywordAlert;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface KeywordAlertRepository extends JpaRepository<KeywordAlert, Long> {

    // 회원의 관심 키워드 목록 (최신순)
    List<KeywordAlert> findByUserIdOrderByCreatedAtDesc(Long userId);

    // 회원의 동일 키워드(대소문자 무시) 중복 확인
    boolean existsByUserIdAndKeywordIgnoreCase(Long userId, String keyword);

    // 회원의 등록 키워드 개수
    long countByUserId(Long userId);

    // 새 게시글 매칭용 전체 키워드 (등록순)
    List<KeywordAlert> findAllByOrderByIdAsc();
}
