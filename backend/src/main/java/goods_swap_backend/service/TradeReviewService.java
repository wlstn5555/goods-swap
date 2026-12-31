
package goods_swap_backend.service;

import goods_swap_backend.entity.TradeApplication;
import goods_swap_backend.entity.TradeMatch;
import goods_swap_backend.entity.TradePost;
import goods_swap_backend.entity.TradeReview;
import goods_swap_backend.repository.TradeApplicationRepository;
import goods_swap_backend.repository.TradeMatchRepository;
import goods_swap_backend.repository.TradePostRepository;
import goods_swap_backend.repository.TradeReviewRepository;
import goods_swap_backend.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class TradeReviewService {

    public static final String NOT_FOUND_USER_MESSAGE = "사용자를 찾을 수 없습니다.";

    private final TradeReviewRepository reviewRepository;
    private final TradeMatchRepository matchRepository;
    private final TradePostRepository postRepository;
    private final TradeApplicationRepository applicationRepository;
    private final UserRepository userRepository;
    private final AuthorProfileSyncService authorProfileSyncService;

    public TradeReviewService(
            TradeReviewRepository reviewRepository,
            TradeMatchRepository matchRepository,
            TradePostRepository postRepository,
            TradeApplicationRepository applicationRepository,
            UserRepository userRepository,
            AuthorProfileSyncService authorProfileSyncService) {

        this.reviewRepository = reviewRepository;
        this.matchRepository = matchRepository;
        this.postRepository = postRepository;
        this.applicationRepository = applicationRepository;
        this.userRepository = userRepository;
        this.authorProfileSyncService = authorProfileSyncService;
    }

    // 교환 후기 작성: 거래 완료된 매칭의 당사자만, 상대방에게 1회만 작성 가능
    @Transactional
    public TradeReview createReview(
            Long matchId,
            Long reviewerId,
            String reviewerNickname,
            Integer rating,
            String content) {

        if (reviewerId == null) {
            throw new IllegalArgumentException("로그인이 필요합니다.");
        }

        if (matchId == null) {
            throw new IllegalArgumentException("매칭 정보를 찾을 수 없습니다.");
        }

        TradeMatch match = matchRepository.findById(matchId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "매칭 정보를 찾을 수 없습니다."));

        TradePost post = postRepository.findById(match.getPostId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "게시글을 찾을 수 없습니다."));

        TradeApplication application = applicationRepository
                .findById(match.getApplicationId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "매칭된 신청을 찾을 수 없습니다."));

        boolean isOwner = post.getUserId() != null
                && post.getUserId().equals(reviewerId);
        boolean isApplicant = application.getUserId() != null
                && application.getUserId().equals(reviewerId);

        if (!isOwner && !isApplicant) {
            throw new IllegalArgumentException(
                    "매칭된 거래 당사자만 후기를 작성할 수 있습니다.");
        }

        if (!match.hasCompleted()) {
            throw new IllegalArgumentException(
                    "거래가 완료된 매칭에만 후기를 작성할 수 있습니다.");
        }

        if (reviewRepository.existsByMatchIdAndReviewerId(matchId, reviewerId)) {
            throw new IllegalStateException(
                    "이미 이 거래에 후기를 작성했습니다.");
        }

        if (rating == null || rating < 1 || rating > 5) {
            throw new IllegalArgumentException(
                    "별점은 1점에서 5점 사이로 선택해 주세요.");
        }

        if (content == null || content.isBlank()) {
            throw new IllegalArgumentException("후기 내용을 입력해 주세요.");
        }

        String trimmedContent = content.trim();

        if (trimmedContent.length() > 1000) {
            throw new IllegalArgumentException(
                    "후기는 1000자 이하로 입력해 주세요.");
        }

        // 후기 대상은 항상 상대방으로 서버에서 강제 지정한다.
        Long targetUserId = isOwner
                ? application.getUserId()
                : post.getUserId();

        if (targetUserId == null || targetUserId.equals(reviewerId)) {
            throw new IllegalArgumentException(
                    "후기 대상 사용자를 확인할 수 없습니다.");
        }

        String nickname = reviewerNickname;
        if (nickname == null || nickname.isBlank()) {
            nickname = "GOODS SWAP 회원";
        } else if (nickname.length() > 30) {
            nickname = nickname.substring(0, 30);
        }

        TradeReview review = new TradeReview();
        review.setMatchId(matchId);
        review.setPostId(match.getPostId());
        review.setReviewerId(reviewerId);
        review.setReviewerNickname(nickname);
        review.setTargetUserId(targetUserId);
        review.setRating(rating);
        review.setContent(trimmedContent);

        return reviewRepository.save(review);
    }

    // 사용자 후기 목록 + 요약 (공개)
    @Transactional(readOnly = true)
    public Map<String, Object> getUserReviewSummary(Long userId) {

        if (userId == null || !userRepository.existsById(userId)) {
            throw new IllegalArgumentException(NOT_FOUND_USER_MESSAGE);
        }

        return buildReviewSummary(userId);
    }

    // 교환터(Shop)에서도 함께 사용하는 후기 요약
    // (사용자 존재 확인은 호출부에서 처리)
    @Transactional(readOnly = true)
    public Map<String, Object> buildReviewSummary(Long targetUserId) {

        List<TradeReview> reviews = reviewRepository
                .findByTargetUserIdOrderByCreatedAtDesc(targetUserId);

        // 후기 작성자의 최신 닉네임을 findAllById 1회 조회로 채운다.
        // (탈퇴·없는 회원이면 후기에 저장된 스냅샷 닉네임을 그대로 둔다)
        authorProfileSyncService.syncReviewerNicknames(reviews);

        long completedTradeCount = countCompletedTrades(targetUserId);

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("userId", targetUserId);
        summary.put("reviews", reviews);
        summary.put("reviewCount", reviews.size());
        summary.put("averageRating", calculateAverageRating(reviews));
        summary.put("completedTradeCount", completedTradeCount);
        summary.put("trustBadge", resolveTrustBadge(completedTradeCount));

        return summary;
    }

    // 내가 이 매칭에 후기를 작성했는지 확인
    @Transactional(readOnly = true)
    public Map<String, Object> getMyReviewStatus(Long matchId, Long userId) {

        if (userId == null) {
            throw new IllegalArgumentException("로그인이 필요합니다.");
        }

        TradeMatch match = matchRepository.findById(matchId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "매칭 정보를 찾을 수 없습니다."));

        TradePost post = postRepository.findById(match.getPostId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "게시글을 찾을 수 없습니다."));

        TradeApplication application = applicationRepository
                .findById(match.getApplicationId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "매칭된 신청을 찾을 수 없습니다."));

        boolean isOwner = post.getUserId() != null
                && post.getUserId().equals(userId);
        boolean isApplicant = application.getUserId() != null
                && application.getUserId().equals(userId);

        if (!isOwner && !isApplicant) {
            throw new IllegalArgumentException(
                    "매칭된 거래 당사자만 확인할 수 있습니다.");
        }

        TradeReview review = reviewRepository
                .findByMatchIdAndReviewerId(matchId, userId)
                .orElse(null);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("matchId", matchId);
        result.put("reviewed", review != null);
        result.put("review", review);

        return result;
    }

    // 사용자가 게시글 작성자 또는 매칭된 신청자로 참여해 완료한 거래 수
    @Transactional(readOnly = true)
    public long countCompletedTrades(Long userId) {

        if (userId == null) {
            return 0;
        }

        long count = 0;
        List<TradeMatch> completedMatches =
                matchRepository.findByStatus("completed");

        for (TradeMatch match : completedMatches) {
            if (!match.hasCompleted()
                    || match.getPostId() == null
                    || match.getApplicationId() == null) {
                continue;
            }

            TradePost post = postRepository.findById(match.getPostId())
                    .orElse(null);

            if (post != null && userId.equals(post.getUserId())) {
                count++;
                continue;
            }

            TradeApplication application = applicationRepository
                    .findById(match.getApplicationId())
                    .orElse(null);

            if (application != null
                    && userId.equals(application.getUserId())) {
                count++;
            }
        }

        return count;
    }

    // 평균 별점 (소수 첫째 자리까지 반올림, 후기가 없으면 0.0)
    private double calculateAverageRating(List<TradeReview> reviews) {

        if (reviews == null || reviews.isEmpty()) {
            return 0.0;
        }

        int sum = 0;
        int count = 0;

        for (TradeReview review : reviews) {
            if (review.getRating() == null) {
                continue;
            }

            sum += review.getRating();
            count++;
        }

        if (count == 0) {
            return 0.0;
        }

        double average = (double) sum / count;
        return Math.round(average * 10.0) / 10.0;
    }

    // 신뢰 배지: 교환 완료 횟수 기준
    // 0건 새싹 교환러 / 1~4건 안심 교환러 / 5~9건 단골 교환러 / 10건+ 베스트 교환러
    private String resolveTrustBadge(long completedTradeCount) {

        if (completedTradeCount >= 10) {
            return "베스트 교환러";
        }

        if (completedTradeCount >= 5) {
            return "단골 교환러";
        }

        if (completedTradeCount >= 1) {
            return "안심 교환러";
        }

        return "새싹 교환러";
    }
}
