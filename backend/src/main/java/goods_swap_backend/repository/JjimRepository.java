package goods_swap_backend.repository;

import goods_swap_backend.entity.Jjim;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface JjimRepository extends JpaRepository<Jjim, Long> {

    // 특정 회원이 찜한 목록 (최신 찜 순)
    List<Jjim> findByUserIdOrderByCreatedAtDesc(Long userId);

    // 특정 회원이 특정 게시글을 찜했는지 확인
    boolean existsByUserIdAndPostId(Long userId, Long postId);

    // 특정 회원의 특정 게시글 찜 조회
    Optional<Jjim> findByUserIdAndPostId(Long userId, Long postId);

    // 특정 게시글의 찜 개수
    long countByPostId(Long postId);

    // 게시글 삭제 시 해당 게시글의 찜 삭제
    void deleteByPostId(Long postId);
}
