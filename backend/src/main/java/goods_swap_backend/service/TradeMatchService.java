
package goods_swap_backend.service;

import goods_swap_backend.entity.TradeApplication;
import goods_swap_backend.entity.TradeMatch;
import goods_swap_backend.entity.TradePost;
import goods_swap_backend.entity.User;
import goods_swap_backend.repository.TradeApplicationRepository;
import goods_swap_backend.repository.TradeMatchRepository;
import goods_swap_backend.repository.TradePostRepository;
import goods_swap_backend.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
public class TradeMatchService {

    private final TradeMatchRepository matchRepository;
    private final TradeApplicationRepository applicationRepository;
    private final TradePostRepository postRepository;
    private final UserRepository userRepository;

    public TradeMatchService(
            TradeMatchRepository matchRepository,
            TradeApplicationRepository applicationRepository,
            TradePostRepository postRepository,
            UserRepository userRepository) {

        this.matchRepository = matchRepository;
        this.applicationRepository = applicationRepository;
        this.postRepository = postRepository;
        this.userRepository = userRepository;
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

        if (matchRepository.existsByPostId(postId)) {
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
            if (!application.getId().equals(applicationId)) {
                application.setStatus("rejected");
            }
        }

        TradeMatch match = new TradeMatch();
        match.setPostId(postId);
        match.setApplicationId(applicationId);
        match.setStatus(TradeMatch.STATUS_MATCHED);

        return matchRepository.save(match);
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
