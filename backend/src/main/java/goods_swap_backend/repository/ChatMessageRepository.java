package goods_swap_backend.repository;

import goods_swap_backend.entity.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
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

    // 게시글 삭제 시 해당 신청들의 채팅 메시지 정리
    void deleteByApplicationIdIn(Collection<Long> applicationIds);
}
