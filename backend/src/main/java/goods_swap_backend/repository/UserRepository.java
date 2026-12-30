
package goods_swap_backend.repository;

import goods_swap_backend.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    Optional<User> findByUsername(String username);

    Optional<User> findByNickname(String nickname);

    boolean existsByEmail(String email);

    boolean existsByUsername(String username);

    boolean existsByNickname(String nickname);

    // 관리자 회원 현황: 최신 가입순(가입 시각 내림차순, 같으면 ID 내림차순)
    List<User> findAllByOrderByCreatedAtDescIdDesc();
}
