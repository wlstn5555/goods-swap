package goods_swap_backend.service;

import goods_swap_backend.entity.TradeMatch;
import goods_swap_backend.repository.ChatMessageRepository;
import goods_swap_backend.repository.TradeMatchRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

// 거래 완료 후 7일이 지난 채팅방의 메시지를 매일 새벽 3시(한국 시간)에 자동 삭제한다.
@Service
public class ChatCleanupScheduler {

    private static final Logger log =
            LoggerFactory.getLogger(ChatCleanupScheduler.class);

    // 거래 완료 후 채팅 내역 보관 기간 (일)
    public static final int RETENTION_DAYS = 7;

    public static final String COMPLETED_STATUS = "completed";

    private final TradeMatchRepository tradeMatchRepository;
    private final ChatMessageRepository chatMessageRepository;

    public ChatCleanupScheduler(
            TradeMatchRepository tradeMatchRepository,
            ChatMessageRepository chatMessageRepository) {
        this.tradeMatchRepository = tradeMatchRepository;
        this.chatMessageRepository = chatMessageRepository;
    }

    // 매일 새벽 3시(Asia/Seoul) 실행
    @Scheduled(cron = "0 0 3 * * *", zone = "Asia/Seoul")
    @Transactional
    public void cleanupExpiredChatMessages() {
        try {
            LocalDateTime cutoff = LocalDateTime.now()
                    .minusDays(RETENTION_DAYS);

            List<TradeMatch> targets = tradeMatchRepository
                    .findByStatusAndCompletedAtBefore(COMPLETED_STATUS, cutoff);

            int targetCount = targets != null ? targets.size() : 0;
            int cleanedRooms = 0;
            long deletedMessages = 0;

            if (targets != null) {
                for (TradeMatch match : targets) {
                    if (match == null || match.getApplicationId() == null) {
                        continue;
                    }

                    long deleted = chatMessageRepository
                            .deleteByApplicationId(match.getApplicationId());

                    if (deleted > 0) {
                        cleanedRooms++;
                        deletedMessages += deleted;
                    }
                }
            }

            log.info("거래 완료 {}일 경과 채팅 자동 삭제 완료 - 대상 매칭 {}건, 삭제 채팅방 {}개, 삭제 메시지 {}건",
                    RETENTION_DAYS,
                    targetCount,
                    cleanedRooms,
                    deletedMessages);

        } catch (Exception e) {
            // 스케줄러 오류가 서버 전체에 영향을 주지 않도록 안전하게 기록만 남긴다.
            log.error("채팅 메시지 자동 삭제 중 오류가 발생했습니다: {}",
                    e.getMessage(), e);
        }
    }
}
