
package goods_swap_backend.service;

import goods_swap_backend.entity.TradePost;
import goods_swap_backend.entity.User;
import goods_swap_backend.repository.ChatMessageRepository;
import goods_swap_backend.repository.JjimRepository;
import goods_swap_backend.repository.ReportRepository;
import goods_swap_backend.repository.TradeApplicationRepository;
import goods_swap_backend.repository.TradeMatchRepository;
import goods_swap_backend.repository.TradePostRepository;
import goods_swap_backend.repository.TradeReviewRepository;
import goods_swap_backend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
public class TradePostService {

    public static final String NOT_FOUND_POST_MESSAGE = "게시글을 찾을 수 없습니다.";
    public static final String FORBIDDEN_UPDATE_MESSAGE = "본인이 작성한 게시글만 수정할 수 있습니다.";
    public static final String FORBIDDEN_DELETE_MESSAGE = "본인이 작성한 게시글만 삭제할 수 있습니다.";

    private static final DateTimeFormatter DATE_TIME_FORMATTER =
            DateTimeFormatter.ofPattern("yyyy년 M월 d일 HH:mm");

    private final TradePostRepository tradePostRepository;
    private final UserRepository userRepository;
    private final KeywordAlertService keywordAlertService;
    private final TradeCompletionService tradeCompletionService;
    private final TradeApplicationCountService tradeApplicationCountService;
    private final AuthorProfileSyncService authorProfileSyncService;
    private final TradeApplicationRepository tradeApplicationRepository;
    private final TradeMatchRepository tradeMatchRepository;
    private final TradeReviewRepository tradeReviewRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final JjimRepository jjimRepository;
    private final ReportRepository reportRepository;

    public TradePostService(
            TradePostRepository tradePostRepository,
            UserRepository userRepository,
            KeywordAlertService keywordAlertService,
            TradeCompletionService tradeCompletionService,
            TradeApplicationCountService tradeApplicationCountService,
            AuthorProfileSyncService authorProfileSyncService,
            TradeApplicationRepository tradeApplicationRepository,
            TradeMatchRepository tradeMatchRepository,
            TradeReviewRepository tradeReviewRepository,
            ChatMessageRepository chatMessageRepository,
            JjimRepository jjimRepository,
            ReportRepository reportRepository) {
        this.tradePostRepository = tradePostRepository;
        this.userRepository = userRepository;
        this.keywordAlertService = keywordAlertService;
        this.tradeCompletionService = tradeCompletionService;
        this.tradeApplicationCountService = tradeApplicationCountService;
        this.authorProfileSyncService = authorProfileSyncService;
        this.tradeApplicationRepository = tradeApplicationRepository;
        this.tradeMatchRepository = tradeMatchRepository;
        this.tradeReviewRepository = tradeReviewRepository;
        this.chatMessageRepository = chatMessageRepository;
        this.jjimRepository = jjimRepository;
        this.reportRepository = reportRepository;
    }

    // 전체 게시글 조회 (숨김·삭제 게시글 제외, 교환 완료 게시글은 유지)
    @Transactional(readOnly = true)
    public List<TradePost> getAllPosts() {
        List<TradePost> posts = tradePostRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .filter(post -> !post.hiddenOrDeleted())
                .toList();

        tradeCompletionService.markCompleted(posts);
        tradeApplicationCountService.markApplicationCounts(posts);
        authorProfileSyncService.syncAuthorProfiles(posts);

        return posts;
    }

    // 게시글 상세 조회 (교환 완료 게시글도 정상 조회)
    @Transactional(readOnly = true)
    public TradePost getPost(Long id) {
        TradePost post = tradePostRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException(
                        NOT_FOUND_POST_MESSAGE));

        tradeCompletionService.markCompleted(post);
        tradeApplicationCountService.markApplicationCount(post);
        authorProfileSyncService.syncAuthorProfile(post);

        return post;
    }

    // 회원별 게시글 조회
    @Transactional(readOnly = true)
    public List<TradePost> getPostsByUser(Long userId) {
        List<TradePost> posts =
                tradePostRepository.findByUserIdOrderByCreatedAtDesc(userId);

        tradeCompletionService.markCompleted(posts);
        tradeApplicationCountService.markApplicationCounts(posts);
        authorProfileSyncService.syncAuthorProfiles(posts);

        return posts;
    }

    // 카테고리별 게시글 조회 (숨김·삭제 게시글 제외, 교환 완료 게시글은 유지)
    @Transactional(readOnly = true)
    public List<TradePost> getPostsByCategory(String category) {
        List<TradePost> posts =
                tradePostRepository.findByCategoryOrderByCreatedAtDesc(category)
                        .stream()
                        .filter(post -> !post.hiddenOrDeleted())
                        .toList();

        tradeCompletionService.markCompleted(posts);
        tradeApplicationCountService.markApplicationCounts(posts);
        authorProfileSyncService.syncAuthorProfiles(posts);

        return posts;
    }

    // 게시글 등록
    @Transactional
    public TradePost createPost(TradePost post, Long userId, String nickname) {
        validateAuthorCanWrite(userId);

        post.setId(null);
        post.setUserId(userId);
        post.setAuthorNickname(nickname);
        post.setStatus("active");
        post.setTradeCompleted(false);
        post.setApplicationCount(0);
        post.setReportCount(0);
        post.setModerationReason(null);
        post.setModeratedAt(null);

        TradePost savedPost = tradePostRepository.save(post);
        authorProfileSyncService.syncAuthorProfile(savedPost);

        // 관심 키워드 알림 발송 실패가 게시글 등록 자체를 막지 않도록 방어한다.
        try {
            keywordAlertService.notifyMatchingUsersForNewPost(savedPost);
        } catch (Exception ignored) {
            // 알림은 부가 기능이므로 실패해도 게시글 등록 결과는 유지한다.
        }

        return savedPost;
    }

    // 게시글 수정
    @Transactional
    public TradePost updatePost(
            Long postId,
            Long userId,
            TradePost updatedPost) {

        TradePost post = getPost(postId);

        if (!post.getUserId().equals(userId)) {
            throw new IllegalArgumentException(FORBIDDEN_UPDATE_MESSAGE);
        }

        post.setTitle(updatedPost.getTitle());
        post.setCategory(updatedPost.getCategory());
        post.setCondition(updatedPost.getCondition());
        post.setWanted(updatedPost.getWanted());
        post.setDescription(updatedPost.getDescription());
        post.setTradeMethod(updatedPost.getTradeMethod());
        post.setShippingMethod(updatedPost.getShippingMethod());
        post.setLocation(updatedPost.getLocation());
        post.setImages(updatedPost.getImages());

        // getPost에서 채운 tradeCompleted는 그대로 유지된다.
        return tradePostRepository.save(post);
    }

    // 게시글 삭제
    // 글에 달린 신청·채팅·후기·매칭·찜·신고를 외래키 안전 순서대로 정리한 뒤 게시글을 삭제한다.
    @Transactional
    public void deletePost(Long postId, Long userId) {
        TradePost post = getPost(postId);

        if (!post.getUserId().equals(userId)) {
            throw new IllegalArgumentException(FORBIDDEN_DELETE_MESSAGE);
        }

        // 1) 해당 글의 신청 id를 조회해 그 신청들의 채팅 메시지를 먼저 정리한다.
        List<Long> applicationIds =
                tradeApplicationRepository.findIdsByPostId(postId);

        if (applicationIds != null && !applicationIds.isEmpty()) {
            chatMessageRepository.deleteByApplicationIdIn(applicationIds);
        }

        // 2) 후기 → 3) 매칭 → 4) 신청 → 5) 찜 → 6) 신고 → 7) 게시글 순서로 삭제
        tradeReviewRepository.deleteByPostId(postId);
        tradeMatchRepository.deleteByPostId(postId);
        tradeApplicationRepository.deleteByPostId(postId);
        jjimRepository.deleteByPostId(postId);
        reportRepository.deleteByPostId(postId);

        tradePostRepository.delete(post);
    }

    // 영구 정지 계정과 정지 기간이 남은 계정의 게시글 작성을 차단한다.
    // 정지 기간이 지난 계정은 자동으로 active 상태로 복구한다.
    private void validateAuthorCanWrite(Long userId) {
        if (userId == null) {
            return;
        }

        User user = userRepository.findById(userId).orElse(null);

        if (user == null) {
            return;
        }

        String accountStatus = user.effectiveAccountStatus();
        LocalDateTime now = LocalDateTime.now();

        if ("suspended".equals(accountStatus)) {
            if (user.getSuspendedUntil() == null
                    || !user.getSuspendedUntil().isAfter(now)) {
                user.setAccountStatus("active");
                user.setSuspendedUntil(null);
                userRepository.save(user);
                return;
            }

            throw new IllegalArgumentException(
                    "계정이 정지되어 게시글을 작성할 수 없습니다. 정지 해제: "
                            + user.getSuspendedUntil().format(DATE_TIME_FORMATTER));
        }

        if ("banned".equals(accountStatus)) {
            throw new IllegalArgumentException(
                    "영구 정지된 계정은 게시글을 작성할 수 없습니다.");
        }
    }
}
