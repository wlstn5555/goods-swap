
package goods_swap_backend.service;

import goods_swap_backend.entity.KeywordAlert;
import goods_swap_backend.entity.TradePost;
import goods_swap_backend.entity.UserNotification;
import goods_swap_backend.repository.KeywordAlertRepository;
import goods_swap_backend.repository.UserNotificationRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class KeywordAlertService {

    public static final int MAX_KEYWORDS_PER_USER = 10;
    public static final int MIN_KEYWORD_LENGTH = 2;
    public static final int MAX_KEYWORD_LENGTH = 20;

    public static final String NOT_FOUND_KEYWORD_MESSAGE =
            "관심 키워드를 찾을 수 없습니다.";
    public static final String FORBIDDEN_KEYWORD_MESSAGE =
            "본인이 등록한 관심 키워드만 삭제할 수 있습니다.";
    public static final String DUPLICATE_KEYWORD_MESSAGE =
            "이미 등록한 관심 키워드입니다.";

    private final KeywordAlertRepository keywordAlertRepository;
    private final UserNotificationRepository notificationRepository;

    public KeywordAlertService(
            KeywordAlertRepository keywordAlertRepository,
            UserNotificationRepository notificationRepository) {
        this.keywordAlertRepository = keywordAlertRepository;
        this.notificationRepository = notificationRepository;
    }

    // 내 관심 키워드 목록 (최신순)
    @Transactional(readOnly = true)
    public List<KeywordAlert> getMyKeywords(Long userId) {

        if (userId == null) {
            throw new IllegalArgumentException("로그인이 필요합니다.");
        }

        return keywordAlertRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    // 관심 키워드 등록
    @Transactional
    public KeywordAlert addKeyword(Long userId, String rawKeyword) {

        if (userId == null) {
            throw new IllegalArgumentException("로그인이 필요합니다.");
        }

        String keyword = normalizeKeyword(rawKeyword);

        if (keyword.length() < MIN_KEYWORD_LENGTH
                || keyword.length() > MAX_KEYWORD_LENGTH) {
            throw new IllegalArgumentException(
                    "관심 키워드는 " + MIN_KEYWORD_LENGTH + "자 이상 "
                            + MAX_KEYWORD_LENGTH + "자 이하로 입력해 주세요.");
        }

        if (keywordAlertRepository.existsByUserIdAndKeywordIgnoreCase(
                userId, keyword)) {
            throw new IllegalStateException(DUPLICATE_KEYWORD_MESSAGE);
        }

        if (keywordAlertRepository.countByUserId(userId)
                >= MAX_KEYWORDS_PER_USER) {
            throw new IllegalArgumentException(
                    "관심 키워드는 최대 " + MAX_KEYWORDS_PER_USER
                            + "개까지 등록할 수 있습니다.");
        }

        KeywordAlert keywordAlert = new KeywordAlert();
        keywordAlert.setUserId(userId);
        keywordAlert.setKeyword(keyword);

        return keywordAlertRepository.save(keywordAlert);
    }

    // 관심 키워드 삭제 (본인 키워드만 가능)
    @Transactional
    public void deleteKeyword(Long userId, Long alertId) {

        if (userId == null) {
            throw new IllegalArgumentException("로그인이 필요합니다.");
        }

        if (alertId == null) {
            throw new IllegalArgumentException(NOT_FOUND_KEYWORD_MESSAGE);
        }

        KeywordAlert keywordAlert = keywordAlertRepository.findById(alertId)
                .orElseThrow(() -> new IllegalArgumentException(
                        NOT_FOUND_KEYWORD_MESSAGE));

        if (keywordAlert.getUserId() == null
                || !keywordAlert.getUserId().equals(userId)) {
            throw new IllegalStateException(FORBIDDEN_KEYWORD_MESSAGE);
        }

        keywordAlertRepository.delete(keywordAlert);
    }

    // 새 게시글 등록 시 관심 키워드가 매칭되는 사용자에게 DB 알림 생성
    // - 작성자 본인 제외
    // - 같은 사용자에게 게시글당 최대 1건 (여러 키워드가 걸리면 콤마로 묶어 표시)
    // - 별도 트랜잭션으로 처리해 알림 실패가 게시글 등록을 막지 않도록 한다.
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void notifyMatchingUsersForNewPost(TradePost post) {

        if (post == null || post.getId() == null) {
            return;
        }

        String searchableText = buildSearchableText(post)
                .toLowerCase(Locale.ROOT);

        if (searchableText.isBlank()) {
            return;
        }

        List<KeywordAlert> keywordAlerts = keywordAlertRepository
                .findAllByOrderByIdAsc();

        if (keywordAlerts.isEmpty()) {
            return;
        }

        Map<Long, List<String>> matchedByUser = new LinkedHashMap<>();

        for (KeywordAlert keywordAlert : keywordAlerts) {
            Long targetUserId = keywordAlert.getUserId();

            if (targetUserId == null
                    || targetUserId.equals(post.getUserId())) {
                continue;
            }

            String storedKeyword = keywordAlert.getKeyword();

            if (storedKeyword == null || storedKeyword.isBlank()) {
                continue;
            }

            String normalizedKeyword = storedKeyword.trim()
                    .toLowerCase(Locale.ROOT);

            if (normalizedKeyword.isEmpty()
                    || !searchableText.contains(normalizedKeyword)) {
                continue;
            }

            List<String> matchedKeywords = matchedByUser.computeIfAbsent(
                    targetUserId, key -> new ArrayList<>());

            String displayKeyword = storedKeyword.trim();

            if (!matchedKeywords.contains(displayKeyword)) {
                matchedKeywords.add(displayKeyword);
            }
        }

        if (matchedByUser.isEmpty()) {
            return;
        }

        String postTitle = post.getTitle() == null
                ? ""
                : post.getTitle().trim();
        String authorNickname = post.getAuthorNickname() == null
                || post.getAuthorNickname().isBlank()
                ? "GOODS SWAP 회원"
                : post.getAuthorNickname().trim();
        String link = "/product/" + post.getId();

        for (Map.Entry<Long, List<String>> entry : matchedByUser.entrySet()) {
            Long targetUserId = entry.getKey();
            String matchedLabel = String.join(", ", entry.getValue());

            UserNotification notification = new UserNotification();
            notification.setUserId(targetUserId);
            notification.setType("keyword_match");
            notification.setTitle("관심 키워드 굿즈가 올라왔어요!");
            notification.setMessage(
                    "관심 키워드 [" + matchedLabel
                            + "]와 일치하는 새 굿즈가 올라왔어요.\n"
                            + "게시글: " + postTitle + "\n"
                            + "작성자: " + authorNickname + "\n"
                            + "알림을 눌러 게시글을 확인해 보세요!");
            notification.setLink(link);
            notification.setIsRead(false);
            notificationRepository.save(notification);
        }
    }

    // trim + 연속 공백 정리 + 소문자 정규화
    private String normalizeKeyword(String rawKeyword) {

        if (rawKeyword == null) {
            return "";
        }

        return rawKeyword.trim()
                .replaceAll("\\s+", " ")
                .toLowerCase(Locale.ROOT);
    }

    // 게시글의 제목·교환 희망·카테고리·설명을 합쳐 검색 텍스트 생성
    private String buildSearchableText(TradePost post) {

        StringBuilder builder = new StringBuilder();

        appendSearchableText(builder, post.getTitle());
        appendSearchableText(builder, post.getWanted());
        appendSearchableText(builder, post.getCategory());
        appendSearchableText(builder, post.getDescription());

        return builder.toString();
    }

    private void appendSearchableText(StringBuilder builder, String value) {

        if (value == null || value.isBlank()) {
            return;
        }

        if (builder.length() > 0) {
            builder.append(' ');
        }

        builder.append(value.trim());
    }
}
