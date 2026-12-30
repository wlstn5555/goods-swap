
package goods_swap_backend.repository;

import goods_swap_backend.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    Optional<User> findByNickname(String nickname);

    Optional<User> findByKakaoId(String kakaoId);

    boolean existsByEmail(String email);

    boolean existsByNickname(String nickname);
}
