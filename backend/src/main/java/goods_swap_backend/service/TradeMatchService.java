
package goods_swap_backend.service;

import goods_swap_backend.entity.TradeApplication;
import goods_swap_backend.entity.TradeMatch;
import goods_swap_backend.entity.TradePost;
import goods_swap_backend.entity.User;
import goods_swap_backend.entity.UserNotification;
import goods_swap_backend.repository.TradeApplicationRepository;
import goods_swap_backend.repository.TradeMatchRepository;
import goods_swap_backend.repository.TradePostRepository;
import goods_swap_backend.repository.UserNotificationRepository;
import goods_swap_backend.repository.UserRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;

@Service
public class TradeMatchService {

    // 매칭 시각으로부터 이 시간이 지나면 글 작성자가 매칭을 취소할 수 있다.
    public static final long CANCEL_AVAILABLE_AFTER_HOURS = 1L;

    private static final Logger logger =
            LoggerFactory.getLogger(TradeMatchService.class);

    private final TradeMatchRepository matchRepository;
    private final TradeApplicationRepository applicationRepository;
    private final TradePostRepository postRepository;
    private final UserRepository userRepository;
    private final UserNotificationRepository notificationRepository;

    public TradeMatchService(
            TradeMatchRepository matchRepository,
            TradeApplicationRepository applicationRepository,
            TradePostRepository postRepository,
            UserRepository userRepository,
            UserNotificationRepository notificationRepository) {

        this.matchRepository = matchRepository;
        this.applicationRepository = applicationRepository;
        this.postRepository = postRepository;
        this.userRepository = userRepository;
        this.notificationRepository = notificationRepository;
    }

    // 매칭 확정: 게시글 작성자만 가능
    @Transactional
    public TradeMatch confirmMatch(
            Long postId,
            Long applicationId,
            Long userId) {

        TradePost post = postRepository.findById(postId)
                .orElseThrow(() ->
                        new IllegalArgumentException("게시글을 찾을 수 없습니다."));

        if (!post.getUserId().equals(userId)) {
            throw new IllegalArgumentException(
                    "게시글 작성자만 매칭을 확정할 수 있습니다.");
        }

        // 취소된 매칭이 있는 게시글은 다시 신청을 받아 새 매칭을 만들 수 있다.
        TradeMatch existingMatch = matchRepository.findByPostId(postId)
                .orElse(null);

        if (existingMatch != null && !existingMatch.isCancelled()) {
            throw new IllegalStateException(
                    "이미 매칭이 완료된 게시글입니다.");
        }

        TradeApplication selected = applicationRepository
                .findById(applicationId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "선택한 신청을 찾을 수 없습니다."));

        if (!selected.getPostId().equals(postId)) {
            throw new IllegalArgumentException(
                    "해당 게시글의 신청이 아닙니다.");
        }

        if (!"pending".equals(selected.getStatus())) {
            throw new IllegalStateException(
                    "선택할 수 없는 신청입니다.");
        }

        selected.setStatus("accepted");

        var applications =
                applicationRepository.findByPostIdOrderByCreatedAtDesc(postId);

        for (TradeApplication application : applications) {
            if (application.getId().equals(applicationId)) {
                continue;
            }

            // 이전에 취소된 매칭의 신청은 '매칭 취소됨' 표시를 유지한다.
            if (TradeApplication.STATUS_CANCELLED.equals(
                    application.getStatus())) {
                continue;
            }

            application.setStatus(TradeApplication.STATUS_REJECTED);
        }

        LocalDateTime matchedAt = LocalDateTime.now();

        if (existingMatch != null) {
            // trade_matches에는 post_id 유니크 제약(uk_trade_match_post)이 있어
            // 한 게시글에 매칭 행을 새로 추가할 수 없다.
            // 그래서 취소된 매칭 행을 새 매칭으로 재사용하고,
            // 매칭 시각과 완료·운송장 정보를 초기화한다.
            existingMatch.setApplicationId(applicationId);
            existingMatch.setStatus(TradeMatch.STATUS_MATCHED);
            existingMatch.setCreatedAt(matchedAt);
            existingMatch.setCompletedAt(null);
            existingMatch.setOwnerTrackingCarrier(null);
            existingMatch.setOwnerTrackingNumber(null);
            existingMatch.setApplicantTrackingCarrier(null);
            existingMatch.setApplicantTrackingNumber(null);

            return matchRepository.save(existingMatch);
        }

        TradeMatch match = new TradeMatch();
        match.setPostId(postId);
        match.setApplicationId(applicationId);
        match.setStatus(TradeMatch.STATUS_MATCHED);
        match.setCreatedAt(matchedAt);

        return matchRepository.save(match);
    }

    // 매칭 취소: 게시글 작성자 본인만, 매칭 시각으로부터 1시간이 지난 뒤,
    // 아직 아무도 교환 완료를 누르지 않은(matched) 매칭만 취소할 수 있다.
    // 취소 후 게시글은 active로 남아 다른 pending 신청자를 다시 수락할 수 있다.
    @Transactional
    public TradeMatch cancelMatch(Long matchId, Long userId) {

        MatchContext context = loadMatchContext(matchId);

        if (!isOwner(context, userId)) {
            throw new IllegalArgumentException(
                    "게시글 작성자만 매칭을 취소할 수 있습니다.");
        }

        TradeMatch match = context.match();
        String currentStatus = match.effectiveStatus();

        // 이미 취소된 매칭을 다시 취소해도 결과는 같다. (알림 중복 발송 없음)
        if (TradeMatch.STATUS_CANCELLED.equals(currentStatus)) {
            return match;
        }

        if (match.hasCompleted()) {
            throw new IllegalStateException(
                    "이미 거래가 완료된 매칭은 취소할 수 없습니다.");
        }

        // 한쪽이라도 교환 완료를 누른 매칭(owner_done / applicant_done)은 취소할 수 없다.
        if (!TradeMatch.STATUS_MATCHED.equals(currentStatus)) {
            throw new IllegalStateException(
                    "한쪽이 이미 교환 완료를 눌러 매칭을 취소할 수 없습니다.");
        }

        LocalDateTime createdAt = match.getCreatedAt();

        if (createdAt == null) {
            throw new IllegalStateException(
                    "매칭 시각을 확인할 수 없어 매칭을 취소할 수 없습니다.");
        }

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime cancellableAt = createdAt
                .plusHours(CANCEL_AVAILABLE_AFTER_HOURS);

        if (now.isBefore(cancellableAt)) {
            long remainingSeconds = Duration.between(now, cancellableAt)
                    .getSeconds();
            long remainingMinutes = Math.max(
                    1L,
                    (remainingSeconds + 59L) / 60L);

            throw new IllegalStateException(
                    "매칭 후 1시간이 지나야 취소할 수 있어요. 약 "
                            + remainingMinutes
                            + "분 후에 다시 시도해 주세요.");
        }

        match.setStatus(TradeMatch.STATUS_CANCELLED);
        TradeMatch saved = matchRepository.save(match);

        TradeApplication application = context.application();
        application.setStatus(TradeApplication.STATUS_CANCELLED);

        notifyApplicantMatchCancelled(application, context.post());

        return saved;
    }

    // 매칭 취소 알림 1건 저장 (알림 저장 실패가 취소 처리를 깨지 않도록 분리)
    private void notifyApplicantMatchCancelled(
            TradeApplication application,
            TradePost post) {

        if (application.getUserId() == null) {
            return;
        }

        try {
            String postTitle = post.getTitle() == null
                    ? ""
                    : post.getTitle().trim();

            UserNotification notification = new UserNotification();
            notification.setUserId(application.getUserId());
            notification.setType("match_cancelled");
            notification.setTitle("매칭이 취소되었어요.");
            notification.setMessage(
                    "\"" + postTitle
                            + "\" 게시글의 매칭이 취소되었어요. 매칭 후 1시간 동안 연결이 확인되지 않아 취소되었어요.");
            notification.setLink("/product/" + post.getId());
            notification.setIsRead(false);
            notificationRepository.save(notification);
        } catch (Exception e) {
            logger.warn(
                    "매칭 취소 알림 저장에 실패했습니다. applicationId={}",
                    application.getId(),
                    e);
        }
    }

    // 매칭 정보 조회: 게시글 작성자 또는 선택된 신청자만 가능
    @Transactional(readOnly = true)
    public TradeMatch getMatchByPostId(Long postId, Long userId) {

        TradePost post = postRepository.findById(postId)
                .orElseThrow(() ->
                        new IllegalArgumentException("게시글을 찾을 수 없습니다."));

        TradeMatch match = matchRepository.findByPostId(postId)
                .orElse(null);

        if (match == null) {
            return null;
        }

        TradeApplication application = applicationRepository
                .findById(match.getApplicationId())
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "매칭된 신청을 찾을 수 없습니다."));

        boolean isOwner = post.getUserId().equals(userId);
        boolean isApplicant = application.getUserId().equals(userId);

        if (!isOwner && !isApplicant) {
            throw new IllegalArgumentException(
                    "매칭 정보 조회 권한이 없습니다.");
        }

        return match;
    }

    // 매칭된 신청(applicationId)으로 매칭 정보와 당사자 전용 카카오톡 오픈채팅 링크 조회
    // 게시글 작성자 또는 매칭된 신청자 본인만 조회할 수 있으며,
    // 응답에는 내 링크(myOpenChatUrl)와 상대방 링크(partnerOpenChatUrl)만 담는다.
    // (공개 교환터·비로그인·비매칭 사용자에게는 노출되지 않는다)
    @Transactional(readOnly = true)
    public MatchWithOpenChat getMatchByApplication(
            Long applicationId,
            Long userId) {

        if (applicationId == null) {
            throw new IllegalArgumentException(
                    "매칭 정보를 찾을 수 없습니다.");
        }

        TradeMatch match = matchRepository
                .findFirstByApplicationIdOrderByCreatedAtDesc(applicationId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "매칭 정보를 찾을 수 없습니다."));

        TradePost post = postRepository.findById(match.getPostId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "게시글을 찾을 수 없습니다."));

        TradeApplication application = applicationRepository
                .findById(match.getApplicationId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "매칭된 신청을 찾을 수 없습니다."));

        MatchContext context = new MatchContext(match, post, application);

        boolean isOwner = isOwner(context, userId);
        boolean isApplicant = isApplicant(context, userId);

        if (userId == null || (!isOwner && !isApplicant)) {
            throw new IllegalArgumentException(
                    "매칭된 거래 당사자만 매칭 정보를 조회할 수 있습니다.");
        }

        Long partnerUserId = isOwner
                ? application.getUserId()
                : post.getUserId();

        User me = userRepository.findById(userId).orElse(null);
        User partner = partnerUserId == null
                ? null
                : userRepository.findById(partnerUserId).orElse(null);

        String myOpenChatUrl = me == null
                ? null
                : UserService.safeOpenChatUrl(me.getOpenChatUrl());

        String partnerOpenChatUrl = partner == null
                ? null
                : UserService.safeOpenChatUrl(partner.getOpenChatUrl());

        return new MatchWithOpenChat(match, myOpenChatUrl, partnerOpenChatUrl);
    }

    // 매칭 단건 조회: 게시글 작성자 또는 선택된 신청자만 가능
    @Transactional(readOnly = true)
    public TradeMatch getMatchById(Long matchId, Long userId) {

        MatchContext context = loadMatchContext(matchId);

        if (!isParticipant(context, userId)) {
            throw new IllegalArgumentException(
                    "매칭된 거래 당사자만 매칭 정보를 조회할 수 있습니다.");
        }

        return context.match();
    }

    // 운송장 정보 저장/수정: 게시글 작성자 또는 매칭된 신청자 본인 쪽만 가능
    @Transactional
    public TradeMatch updateTracking(
            Long matchId,
            Long userId,
            String carrier,
            String trackingNumber) {

        MatchContext context = loadMatchContext(matchId);

        if (!isParticipant(context, userId)) {
            throw new IllegalArgumentException(
                    "매칭된 거래 당사자만 운송장 정보를 입력할 수 있습니다.");
        }

        // 취소된 매칭에는 운송장 정보를 입력할 수 없다.
        if (context.match().isCancelled()) {
            throw new IllegalStateException(
                    "취소된 매칭에는 운송장 정보를 입력할 수 없습니다.");
        }

        if (carrier == null || carrier.isBlank()
                || trackingNumber == null || trackingNumber.isBlank()) {
            throw new IllegalArgumentException(
                    "택배사와 운송장 번호를 모두 입력해 주세요.");
        }

        String trimmedCarrier = carrier.trim();
        String trimmedNumber = trackingNumber.trim();

        if (trimmedCarrier.length() > 40) {
            throw new IllegalArgumentException(
                    "택배사 이름은 40자 이하로 입력해 주세요.");
        }

        if (trimmedNumber.length() > 60) {
            throw new IllegalArgumentException(
                    "운송장 번호는 60자 이하로 입력해 주세요.");
        }

        TradeMatch match = context.match();

        if (isOwner(context, userId)) {
            match.setOwnerTrackingCarrier(trimmedCarrier);
            match.setOwnerTrackingNumber(trimmedNumber);
        } else {
            match.setApplicantTrackingCarrier(trimmedCarrier);
            match.setApplicantTrackingNumber(trimmedNumber);
        }

        return matchRepository.save(match);
    }

    // 교환 완료 처리: 게시글 작성자 또는 매칭된 신청자 본인만 가능
    // 한쪽이 먼저 누르면 그쪽 완료(owner_done / applicant_done)만 기록하고,
    // 양쪽 모두 누르면 비로소 거래를 completed로 바꾸고 완료 시각을 남긴다.
    // 운송장 번호 등 추가 정보는 필요하지 않다.
    @Transactional
    public TradeMatch completeMatch(Long matchId, Long userId) {

        MatchContext context = loadMatchContext(matchId);

        if (!isParticipant(context, userId)) {
            throw new IllegalArgumentException(
                    "매칭된 거래 당사자만 거래 완료 처리할 수 있습니다.");
        }

        TradeMatch match = context.match();

        // 취소된 매칭은 다시 교환 완료로 바꿀 수 없다.
        if (match.isCancelled()) {
            throw new IllegalStateException(
                    "취소된 매칭은 교환 완료 처리할 수 없습니다.");
        }

        // 이미 완료된 거래는 완료 시각을 유지한 채 그대로 반환한다.
        if (match.hasCompleted()) {
            return match;
        }

        boolean owner = isOwner(context, userId);
        String currentStatus = match.effectiveStatus();

        String myDoneStatus = owner
                ? TradeMatch.STATUS_OWNER_DONE
                : TradeMatch.STATUS_APPLICANT_DONE;
        String partnerDoneStatus = owner
                ? TradeMatch.STATUS_APPLICANT_DONE
                : TradeMatch.STATUS_OWNER_DONE;

        // 같은 사람이 다시 눌러도 상태는 그대로다.
        if (myDoneStatus.equals(currentStatus)) {
            return match;
        }

        // 상대방이 이미 완료를 눌렀다면 양쪽 모두 완료된 것이므로 거래를 완료한다.
        if (partnerDoneStatus.equals(currentStatus)) {
            match.setStatus(TradeMatch.STATUS_COMPLETED);
            match.setCompletedAt(LocalDateTime.now());
            return matchRepository.save(match);
        }

        match.setStatus(myDoneStatus);

        return matchRepository.save(match);
    }

    // 매칭 + 게시글 + 신청 정보를 함께 불러온다.
    private MatchContext loadMatchContext(Long matchId) {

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

        return new MatchContext(match, post, application);
    }

    private boolean isOwner(MatchContext context, Long userId) {
        return userId != null
                && context.post().getUserId() != null
                && context.post().getUserId().equals(userId);
    }

    private boolean isApplicant(MatchContext context, Long userId) {
        return userId != null
                && context.application().getUserId() != null
                && context.application().getUserId().equals(userId);
    }

    private boolean isParticipant(MatchContext context, Long userId) {
        return isOwner(context, userId) || isApplicant(context, userId);
    }

    private record MatchContext(
            TradeMatch match,
            TradePost post,
            TradeApplication application) {
    }

    // 매칭 정보 + 당사자 본인/상대방의 오픈채팅 링크
    public record MatchWithOpenChat(
            TradeMatch match,
            String myOpenChatUrl,
            String partnerOpenChatUrl) {
    }
}
