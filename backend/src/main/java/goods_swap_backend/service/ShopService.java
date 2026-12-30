
package goods_swap_backend.service;

import goods_swap_backend.entity.TradePost;
import goods_swap_backend.entity.User;
import goods_swap_backend.repository.TradePostRepository;
import goods_swap_backend.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ShopService {

    private final UserRepository userRepository;
    private final TradePostRepository tradePostRepository;
    private final TradeReviewService tradeReviewService;
    private final TradeCompletionService tradeCompletionService;
    private final TradeApplicationCountService tradeApplicationCountService;
    private final AuthorProfileSyncService authorProfileSyncService;

    public ShopService(
            UserRepository userRepository,
            TradePostRepository tradePostRepository,
            TradeReviewService tradeReviewService,
            TradeCompletionService tradeCompletionService,
            TradeApplicationCountService tradeApplicationCountService,
            AuthorProfileSyncService authorProfileSyncService) {

        this.userRepository = userRepository;
        this.tradePostRepository = tradePostRepository;
        this.tradeReviewService = tradeReviewService;
        this.tradeCompletionService = tradeCompletionService;
        this.tradeApplicationCountService = tradeApplicationCountService;
        this.authorProfileSyncService = authorProfileSyncService;
    }

    // 교환터(유저 공개 프로필) 조회 (비로그인 공개)
    // 개인정보(이메일·비밀번호·생년월일·제재 정보 등)는 절대 포함하지 않는다.
    @Transactional(readOnly = true)
    public Map<String, Object> getUserShop(Long userId) {

        if (userId == null) {
            throw new IllegalArgumentException(
                    TradeReviewService.NOT_FOUND_USER_MESSAGE);
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException(
                        TradeReviewService.NOT_FOUND_USER_MESSAGE));

        List<TradePost> posts = tradePostRepository
                .findByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .filter(post -> !post.hiddenOrDeleted())
                .toList();

        // 교환 완료된 게시글도 계속 노출하되 tradeCompleted로 표시한다.
        tradeCompletionService.markCompleted(posts);
        tradeApplicationCountService.markApplicationCounts(posts);
        authorProfileSyncService.syncAuthorProfiles(posts);

        String profileImage = user.getProfileImage();
        if (profileImage == null || profileImage.isBlank()) {
            profileImage = null;
        }

        // 공개 교환터 응답이므로 카카오톡 오픈채팅 링크(openChatUrl)는 절대 포함하지 않는다.
        Map<String, Object> shop = new LinkedHashMap<>();
        shop.put("userId", user.getId());
        shop.put("nickname", user.getNickname());
        shop.put("profileImage", profileImage);
        shop.put("posts", posts);
        shop.putAll(tradeReviewService.buildReviewSummary(userId));

        return shop;
    }
}
