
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

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
public class TradeApplicationService {

        private static final Logger logger =
                        LoggerFactory.getLogger(TradeApplicationService.class);

        private static final DateTimeFormatter DATE_TIME_FORMATTER =
                        DateTimeFormatter.ofPattern("yyyy년 M월 d일 HH:mm");

        private final TradeApplicationRepository applicationRepository;
        private final TradePostRepository postRepository;
        private final UserRepository userRepository;
        private final TradeMatchRepository matchRepository;
        private final UserNotificationRepository notificationRepository;
        private final AuthorProfileSyncService authorProfileSyncService;

        public TradeApplicationService(
                        TradeApplicationRepository applicationRepository,
                        TradePostRepository postRepository,
                        UserRepository userRepository,
                        TradeMatchRepository matchRepository,
                        UserNotificationRepository notificationRepository,
                        AuthorProfileSyncService authorProfileSyncService) {
                this.applicationRepository = applicationRepository;
                this.postRepository = postRepository;
                this.userRepository = userRepository;
                this.matchRepository = matchRepository;
                this.notificationRepository = notificationRepository;
                this.authorProfileSyncService = authorProfileSyncService;
        }

        // 특정 게시글의 신청 목록 조회
        // 신청자 최신 프로필 사진·닉네임을 findAllById 1회 조회로 채워 내려준다.
        @Transactional(readOnly = true)
        public List<TradeApplication> getApplicationsByPost(
                        Long postId,
                        Long userId) {

                TradePost post = postRepository.findById(postId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "게시글을 찾을 수 없습니다."));

                if (!post.getUserId().equals(userId)) {
                        throw new IllegalArgumentException(
                                        "게시글 작성자만 신청 목록을 조회할 수 있습니다.");
                }

                List<TradeApplication> applications = applicationRepository
                                .findByPostIdOrderByCreatedAtDesc(postId);

                authorProfileSyncService.syncApplicantProfiles(applications);

                return applications;
        }

        // 특정 게시글의 신청 개수 조회 (공개)
        @Transactional(readOnly = true)
        public long getApplicationCountByPost(Long postId) {
                if (!postRepository.existsById(postId)) {
                        throw new IllegalArgumentException("게시글을 찾을 수 없습니다.");
                }

                return applicationRepository.countByPostId(postId);
        }

        // 특정 사용자의 신청 목록 조회
        // 신청자(본인) 최신 프로필 사진·닉네임을 findAllById 1회 조회로 채워 내려준다.
        @Transactional(readOnly = true)
        public List<TradeApplication> getApplicationsByUser(Long userId) {
                List<TradeApplication> applications = applicationRepository
                                .findByUserIdOrderByCreatedAtDesc(userId);

                authorProfileSyncService.syncApplicantProfiles(applications);

                return applications;
        }

        // 교환 신청 등록
        @Transactional
        public TradeApplication createApplication(
                        Long postId,
                        Long userId,
                        String nickname,
                        TradeApplication application) {

                TradePost post = postRepository.findById(postId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "게시글을 찾을 수 없습니다."));

                // 숨김·삭제 처리된 게시글에는 신청할 수 없다.
                if (post.hiddenOrDeleted()) {
                        if ("deleted".equals(post.effectiveStatus())) {
                                throw new IllegalArgumentException(
                                                "삭제 처리된 게시글에는 교환을 신청할 수 없습니다.");
                        }

                        throw new IllegalArgumentException(
                                        "신고 누적으로 숨김 처리된 게시글에는 교환을 신청할 수 없습니다.");
                }

                // 이미 교환이 완료된 게시글에는 새로 신청할 수 없다.
                boolean tradeCompleted = post.getId() == null
                                ? false
                                : matchRepository.findByPostId(post.getId())
                                                .map(TradeMatch::hasCompleted)
                                                .orElse(false);

                if (tradeCompleted) {
                        throw new IllegalArgumentException(
                                        "이미 교환이 완료된 게시글입니다.");
                }

                if (post.getUserId().equals(userId)) {
                        throw new IllegalArgumentException(
                                        "본인이 작성한 게시글에는 신청할 수 없습니다.");
                }

                // 정지·영구 정지 계정은 신청할 수 없다.
                validateApplicantCanApply(userId);

                if (applicationRepository.existsByPostIdAndUserId(postId, userId)) {
                        throw new IllegalArgumentException(
                                        "이미 신청한 게시글입니다.");
                }

                application.setId(null);
                application.setPostId(postId);
                application.setUserId(userId);
                application.setNickname(nickname);
                application.setStatus("pending");

                TradeApplication saved = applicationRepository.save(application);

                // 응답에도 신청자 최신 프로필 사진을 채워 내려준다.
                authorProfileSyncService.syncApplicantProfile(saved);

                return saved;
        }

        // 신청 수락 및 나머지 신청 자동 거절
        @Transactional
        public TradeApplication acceptApplication(
                        Long postId,
                        Long applicationId,
                        Long userId) {

                TradePost post = postRepository.findById(postId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "게시글을 찾을 수 없습니다."));

                if (!post.getUserId().equals(userId)) {
                        throw new IllegalArgumentException(
                                        "게시글 작성자만 신청을 수락할 수 있습니다.");
                }

                List<TradeApplication> applications = applicationRepository
                                .findByPostIdOrderByCreatedAtDesc(postId);

                TradeApplication selected = applications.stream()
                                .filter(app -> app.getId().equals(applicationId))
                                .findFirst()
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "선택한 신청을 찾을 수 없습니다."));

                if (!TradeApplication.STATUS_PENDING.equals(
                                selected.getStatus())) {
                        throw new IllegalArgumentException(
                                        "이미 처리된 신청입니다.");
                }

                for (TradeApplication application : applications) {
                        if (application.getId().equals(applicationId)) {
                                application.setStatus(
                                                TradeApplication.STATUS_ACCEPTED);
                                continue;
                        }

                        // 이전에 취소된 매칭의 신청은 '매칭 취소됨' 표시를 유지한다.
                        if (TradeApplication.STATUS_CANCELLED.equals(
                                        application.getStatus())) {
                                continue;
                        }

                        application.setStatus(TradeApplication.STATUS_REJECTED);
                }

                return selected;
        }

        // 신청 거절
        @Transactional
        public TradeApplication rejectApplication(
                        Long postId,
                        Long applicationId,
                        Long userId) {

                TradePost post = postRepository.findById(postId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "게시글을 찾을 수 없습니다."));

                if (!post.getUserId().equals(userId)) {
                        throw new IllegalArgumentException(
                                        "게시글 작성자만 신청을 거절할 수 있습니다.");
                }

                TradeApplication application = applicationRepository
                                .findById(applicationId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "신청을 찾을 수 없습니다."));

                if (!application.getPostId().equals(postId)) {
                        throw new IllegalArgumentException(
                                        "게시글과 신청 정보가 일치하지 않습니다.");
                }

                if (!"pending".equals(application.getStatus())) {
                        throw new IllegalArgumentException(
                                        "이미 처리된 신청입니다.");
                }

                application.setStatus("rejected");
                notifyRejectedApplicant(application, post);

                return application;
        }

        // 신청자에게 거절 알림 1건 저장 (알림 저장 실패가 거절 처리를 깨지 않도록 분리)
        private void notifyRejectedApplicant(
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
                        notification.setType("application_rejected");
                        notification.setTitle("교환 신청이 거절되었어요.");
                        notification.setMessage(
                                        "\"" + postTitle
                                                        + "\" 게시글의 교환 신청이 거절되었어요.");
                        notification.setLink("/product/" + post.getId());
                        notification.setIsRead(false);
                        notificationRepository.save(notification);
                } catch (Exception e) {
                        logger.warn(
                                        "교환 신청 거절 알림 저장에 실패했습니다. applicationId={}",
                                        application.getId(),
                                        e);
                }
        }

        // 채팅방용 신청 정보 조회
        @Transactional(readOnly = true)
        public TradeApplication getApplicationForChat(
                        Long applicationId,
                        Long userId) {

                TradeApplication application = applicationRepository
                                .findById(applicationId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "교환 신청을 찾을 수 없습니다."));

                TradePost post = postRepository.findById(application.getPostId())
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "게시글을 찾을 수 없습니다."));

                String status = application.getStatus();

                // 채팅 화면은 매칭된(accepted) 신청과 함께, 취소된 매칭 안내를
                // 보여 줄 수 있도록 취소된(cancelled) 신청도 열 수 있다.
                if (!TradeApplication.STATUS_ACCEPTED.equals(status)
                                && !TradeApplication.STATUS_CANCELLED.equals(status)) {
                        throw new IllegalArgumentException(
                                        "매칭이 완료된 신청만 채팅할 수 있습니다.");
                }

                boolean isOwner = post.getUserId().equals(userId);
                boolean isApplicant = application.getUserId().equals(userId);

                if (!isOwner && !isApplicant) {
                        throw new IllegalArgumentException(
                                        "채팅방 접근 권한이 없습니다.");
                }

                // 채팅 화면에서 신청자 최신 프로필 사진·닉네임을 표시할 수 있게 채운다.
                authorProfileSyncService.syncApplicantProfile(application);

                return application;
        }

        // 영구 정지 계정과 정지 기간이 남은 계정의 교환 신청을 차단한다.
        // 정지 기간이 지난 계정은 자동으로 active 상태로 복구한다.
        private void validateApplicantCanApply(Long userId) {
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
                                        "계정이 정지되어 교환을 신청할 수 없습니다. 정지 해제: "
                                                        + user.getSuspendedUntil()
                                                                        .format(DATE_TIME_FORMATTER));
                }

                if ("banned".equals(accountStatus)) {
                        throw new IllegalArgumentException(
                                        "영구 정지된 계정은 교환을 신청할 수 없습니다.");
                }
        }
}
