package goods_swap_backend.repository;

import goods_swap_backend.entity.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {

    // 채팅방 메시지 목록 (오래된 순)
    List<ChatMessage> findByApplicationIdOrderByCreatedAtAsc(Long applicationId);

    // 상대방이 보낸 안 읽은 메시지 개수
    long countByApplicationIdAndSenderIdNotAndIsReadFalse(
            Long applicationId,
            Long userId);

    // 채팅방의 마지막 메시지
    Optional<ChatMessage> findTopByApplicationIdOrderByCreatedAtDesc(
            Long applicationId);

    // 거래 완료 후 일정 기간이 지난 채팅방의 메시지 전체 삭제
    long deleteByApplicationId(Long applicationId);
}
