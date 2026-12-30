
package goods_swap_backend.service;

import goods_swap_backend.entity.Report;
import goods_swap_backend.entity.TradePost;
import goods_swap_backend.entity.User;
import goods_swap_backend.entity.UserNotification;
import goods_swap_backend.repository.ReportRepository;
import goods_swap_backend.repository.TradePostRepository;
import goods_swap_backend.repository.UserNotificationRepository;
import goods_swap_backend.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ReportService {

    // 운영정책 기준
    public static final int HIDE_THRESHOLD = 3;
    public static final int DELETE_THRESHOLD = 5;
    public static final int SUSPEND_VIOLATION_THRESHOLD = 3;
    public static final int BAN_VIOLATION_THRESHOLD = 5;
    public static final int SUSPEND_DAYS = 7;

    private static final DateTimeFormatter DATE_TIME_FORMATTER =
            DateTimeFormatter.ofPattern("yyyy년 M월 d일 HH:mm");

    private final ReportRepository reportRepository;
    private final TradePostRepository tradePostRepository;
    private final UserRepository userRepository;
    private final UserNotificationRepository notificationRepository;

    public ReportService(
            ReportRepository reportRepository,
            TradePostRepository tradePostRepository,
            UserRepository userRepository,
            UserNotificationRepository notificationRepository) {
        this.reportRepository = reportRepository;
        this.tradePostRepository = tradePostRepository;
        this.userRepository = userRepository;
        this.notificationRepository = notificationRepository;
    }

    // 게시글 신고 접수 + 단계별 자동 제재
    @Transactional
    public Map<String, Object> submitReport(
            Long postId,
            Long reporterId,
            String reason,
            String detail) {

        if (postId == null) {
            throw new IllegalArgumentException("게시글을 찾을 수 없습니다.");
        }

        if (reporterId == null) {
            throw new IllegalArgumentException("로그인이 필요합니다.");
        }

        TradePost post = tradePostRepository.findById(postId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "게시글을 찾을 수 없습니다."));

        if ("deleted".equals(post.effectiveStatus())) {
            throw new IllegalArgumentException(
                    "이미 삭제 처리된 게시글은 신고할 수 없습니다.");
        }

        if (post.getUserId() != null && post.getUserId().equals(reporterId)) {
            throw new IllegalArgumentException(
                    "본인이 작성한 게시글은 신고할 수 없습니다.");
        }

        if (reason == null || reason.isBlank()) {
            throw new IllegalArgumentException(
                    "신고 사유를 선택해 주세요.");
        }

        if (reportRepository.existsByPostIdAndReporterId(postId, reporterId)) {
            throw new IllegalArgumentException(
                    "이미 신고한 게시글입니다.");
        }

        String trimmedReason = reason.trim();
        if (trimmedReason.length() > 50) {
            trimmedReason = trimmedReason.substring(0, 50);
        }

        String trimmedDetail = (detail == null || detail.isBlank())
                ? null
                : detail.trim();

        Report report = new Report();
        report.setPostId(postId);
        report.setReporterId(reporterId);
        report.setReason(trimmedReason);
        report.setDetail(trimmedDetail);
        reportRepository.save(report);

        long reportCount = reportRepository.countByPostId(postId);
        post.setReportCount((int) reportCount);

        LocalDateTime now = LocalDateTime.now();
        String currentStatus = post.effectiveStatus();
        String message;

        if (reportCount >= DELETE_THRESHOLD && !"deleted".equals(currentStatus)) {
            // 신고 5건 누적: 게시글 삭제 처리 + 작성자 위반 횟수 증가 + 계정 제재
            String moderationReason = "신고 누적 " + reportCount
                    + "건으로 삭제 처리되었습니다. 최근 신고 사유: " + trimmedReason;

            post.setStatus("deleted");
            post.setModerationReason(moderationReason);
            post.setModeratedAt(now);
            tradePostRepository.save(post);

            User author = post.getUserId() == null
                    ? null
                    : userRepository.findById(post.getUserId()).orElse(null);
            int violations = 0;

            if (author != null) {
                violations = author.effectiveViolationCount() + 1;
                author.setViolationCount(violations);
            }

            createNotification(
                    post.getUserId(),
                    "report_deleted",
                    "게시글이 삭제 처리되었어요",
                    "\"" + post.getTitle() + "\" 게시글이 신고 누적 " + reportCount
                            + "건으로 삭제 처리되었어요.\n"
                            + "사유: " + trimmedReason + "\n"
                            + "처리 시각: " + now.format(DATE_TIME_FORMATTER) + "\n"
                            + "운영정책에 따라 삭제 누적 3회 시 7일 정지, 5회 시 영구 정지됩니다.",
                    "/product/" + post.getId());

            if (author != null) {
                if (violations >= BAN_VIOLATION_THRESHOLD) {
                    // 삭제 5회 누적: 영구 정지
                    author.setAccountStatus("banned");
                    author.setSuspendedUntil(null);
                    userRepository.save(author);

                    createNotification(
                            author.getId(),
                            "account_banned",
                            "계정이 영구 정지되었어요",
                            "삭제 처리된 게시글 누적 위반 " + violations
                                    + "회로 계정이 영구 정지되었어요.\n"
                                    + "정지된 계정은 게시글 작성과 교환 신청이 제한됩니다.",
                            "/notifications");
                } else if (violations >= SUSPEND_VIOLATION_THRESHOLD) {
                    // 삭제 3회 누적: 7일 정지
                    LocalDateTime suspendedUntil = now.plusDays(SUSPEND_DAYS);
                    author.setAccountStatus("suspended");
                    author.setSuspendedUntil(suspendedUntil);
                    userRepository.save(author);

                    createNotification(
                            author.getId(),
                            "account_suspended",
                            "계정이 7일 동안 정지되었어요",
                            "삭제 처리된 게시글 누적 위반 " + violations + "회로 계정이 "
                                    + suspendedUntil.format(DATE_TIME_FORMATTER)
                                    + "까지 정지되었어요.\n"
                                    + "정지 기간 동안 게시글 작성과 교환 신청이 제한됩니다.",
                            "/notifications");
                } else {
                    userRepository.save(author);
                }
            }

            message = "신고가 접수되어 게시글이 삭제 처리되었습니다.";

        } else if (reportCount >= HIDE_THRESHOLD
                && "active".equals(currentStatus)) {
            // 신고 3건 누적: 게시글 숨김 처리
            String moderationReason = "신고 누적 " + reportCount
                    + "건으로 숨김 처리되었습니다. 최근 신고 사유: " + trimmedReason;

            post.setStatus("hidden");
            post.setModerationReason(moderationReason);
            post.setModeratedAt(now);
            tradePostRepository.save(post);

            createNotification(
                    post.getUserId(),
                    "report_hidden",
                    "게시글이 숨김 처리되었어요",
                    "\"" + post.getTitle() + "\" 게시글이 신고 누적 " + reportCount
                            + "건으로 숨김 처리되었어요.\n"
                            + "사유: " + trimmedReason + "\n"
                            + "처리 시각: " + now.format(DATE_TIME_FORMATTER) + "\n"
                            + "운영정책에 따라 5건 누적 시 삭제 처리됩니다.",
                    "/product/" + post.getId());

            message = "신고가 접수되어 게시글이 숨김 처리되었습니다.";

        } else {
            tradePostRepository.save(post);
            message = "신고가 접수되었습니다.";
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("reportCount", (int) reportCount);
        result.put("postStatus", post.effectiveStatus());
        result.put("message", message);
        return result;
    }

    // 내 DB 알림 목록 조회 (최신순)
    @Transactional(readOnly = true)
    public List<UserNotification> getMyNotifications(Long userId) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    // 내 DB 알림 읽음 처리
    @Transactional
    public UserNotification markNotificationRead(Long notificationId, Long userId) {

        UserNotification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "알림을 찾을 수 없습니다."));

        if (notification.getUserId() == null
                || !notification.getUserId().equals(userId)) {
            throw new IllegalArgumentException(
                    "본인의 알림만 읽음 처리할 수 있습니다.");
        }

        notification.setIsRead(true);
        return notificationRepository.save(notification);
    }

    // DB 알림 저장
    private void createNotification(
            Long userId,
            String type,
            String title,
            String message,
            String link) {

        if (userId == null) {
            return;
        }

        UserNotification notification = new UserNotification();
        notification.setUserId(userId);
        notification.setType(type);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setLink(link);
        notification.setIsRead(false);
        notificationRepository.save(notification);
    }
}
