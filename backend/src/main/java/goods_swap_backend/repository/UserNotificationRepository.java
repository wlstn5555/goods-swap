
package goods_swap_backend.repository;

import goods_swap_backend.entity.UserNotification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UserNotificationRepository extends JpaRepository<UserNotification, Long> {

    // 회원의 알림 목록 (최신순)
    List<UserNotification> findByUserIdOrderByCreatedAtDesc(Long userId);
}
