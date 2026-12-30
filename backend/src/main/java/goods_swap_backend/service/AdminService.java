
package goods_swap_backend.service;

import goods_swap_backend.entity.Inquiry;
import goods_swap_backend.entity.Report;
import goods_swap_backend.entity.TradePost;
import goods_swap_backend.entity.User;
import goods_swap_backend.entity.UserNotification;
import goods_swap_backend.repository.InquiryRepository;
import goods_swap_backend.repository.ReportRepository;
import goods_swap_backend.repository.TradePostRepository;
import goods_swap_backend.repository.UserNotificationRepository;
import goods_swap_backend.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class AdminService {

    public static final String ADMIN_REQUIRED_MESSAGE = "관리자 권한이 필요합니다.";

    private static final DateTimeFormatter DATE_TIME_FORMATTER =
            DateTimeFormatter.ofPattern("yyyy년 M월 d일 HH:mm");

    private final ReportRepository reportRepository;
    private final TradePostRepository tradePostRepository;
    private final UserRepository userRepository;
    private final UserNotificationRepository notificationRepository;
    private final InquiryRepository inquiryRepository;

    public AdminService(
            ReportRepository reportRepository,
            TradePostRepository tradePostRepository,
            UserRepository userRepository,
            UserNotificationRepository notificationRepository,
            InquiryRepository inquiryRepository) {
        this.reportRepository = reportRepository;
        this.tradePostRepository = tradePostRepository;
        this.userRepository = userRepository;
        this.notificationRepository = notificationRepository;
        this.inquiryRepository = inquiryRepository;
    }

    // 관리자 권한 확인 ("ADMIN"이 아니면 403 처리용 SecurityException)
    public void verifyAdmin(User user) {
        if (user == null || !user.isAdmin()) {
            throw new SecurityException(ADMIN_REQUIRED_MESSAGE);
        }
    }

    // 신고가 1건 이상 있거나 숨김·삭제 처리된 게시글 목록
    // 각 게시글의 신고 상세와 작성자 제재 정보(이메일·비밀번호 제외)를 함께 반환한다.
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getReportedPosts() {

        List<TradePost> posts = tradePostRepository.findAllByOrderByCreatedAtDesc();
        List<Map<String, Object>> result = new ArrayList<>();

        for (TradePost post : posts) {
            if (post.effectiveReportCount() <= 0 && !post.hiddenOrDeleted()) {
                continue;
            }

            List<Report> reports = reportRepository
                    .findByPostIdOrderByCreatedAtDesc(post.getId());

            List<Map<String, Object>> reportDetails = new ArrayList<>();
            for (Report report : reports) {
                Map<String, Object> detail = new LinkedHashMap<>();
                detail.put("id", report.getId());
                detail.put("reason", report.getReason());
                detail.put("detail", report.getDetail());
                detail.put("createdAt", report.getCreatedAt());
                reportDetails.add(detail);
            }

            int reportCount = Math.max(post.effectiveReportCount(), reports.size());

            Map<String, Object> item = new LinkedHashMap<>();
            item.put("postId", post.getId());
            item.put("title", post.getTitle());
            item.put("category", post.getCategory());
            item.put("wanted", post.getWanted());
            item.put("authorId", post.getUserId());
            item.put("status", post.effectiveStatus());
            item.put("reportCount", reportCount);
            item.put("moderationReason", post.getModerationReason());
            item.put("moderatedAt", post.getModeratedAt());
            item.put("createdAt", post.getCreatedAt());
            item.put("reports", reportDetails);

            User author = post.getUserId() == null
                    ? null
                    : userRepository.findById(post.getUserId()).orElse(null);

            item.put("authorNickname",
                    author != null && author.getNickname() != null
                            ? author.getNickname()
                            : post.getAuthorNickname());

            if (author != null) {
                Map<String, Object> authorInfo = new LinkedHashMap<>();
                authorInfo.put("id", author.getId());
                authorInfo.put("nickname", author.getNickname());
                authorInfo.put("accountStatus", author.effectiveAccountStatus());
                authorInfo.put("violationCount", author.effectiveViolationCount());
                authorInfo.put("suspendedUntil", author.getSuspendedUntil());
                item.put("author", authorInfo);
            } else {
                item.put("author", null);
            }

            result.add(item);
        }

        return result;
    }

    // 게시글 복구 (숨김·삭제 해제) + 작성자 알림
    @Transactional
    public Map<String, Object> restorePost(Long postId) {

        TradePost post = tradePostRepository.findById(postId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "게시글을 찾을 수 없습니다."));

        post.setStatus("active");
        post.setModerationReason(null);
        post.setModeratedAt(null);
        tradePostRepository.save(post);

        createNotification(
                post.getUserId(),
                "post_restored",
                "게시글이 복구되었어요",
                "이의제기 검토로 게시글이 복구되었어요.",
                "/product/" + post.getId());

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("message", "게시글이 복구되었습니다.");
        result.put("postId", post.getId());
        result.put("postStatus", post.effectiveStatus());
        return result;
    }

    // 관리자 강제 삭제 + 작성자 위반 횟수 증가 및 3회/5회 정지·영구정지 적용
    @Transactional
    public Map<String, Object> forceDeletePost(Long postId, String reason) {

        TradePost post = tradePostRepository.findById(postId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "게시글을 찾을 수 없습니다."));

        if ("deleted".equals(post.effectiveStatus())) {
            throw new IllegalArgumentException(
                    "이미 삭제 처리된 게시글입니다.");
        }

        if (reason == null || reason.isBlank()) {
            throw new IllegalArgumentException("삭제 사유를 입력해 주세요.");
        }

        String trimmedReason = reason.trim();
        LocalDateTime now = LocalDateTime.now();

        post.setStatus("deleted");
        post.setModerationReason("관리자 강제 삭제: " + trimmedReason);
        post.setModeratedAt(now);
        tradePostRepository.save(post);

        User author = post.getUserId() == null
                ? null
                : userRepository.findById(post.getUserId()).orElse(null);

        int violations = 0;

        createNotification(
                post.getUserId(),
                "report_deleted",
                "게시글이 삭제 처리되었어요",
                "\"" + post.getTitle() + "\" 게시글이 관리자 검토로 삭제 처리되었어요.\n"
                        + "사유: " + trimmedReason + "\n"
                        + "처리 시각: " + now.format(DATE_TIME_FORMATTER) + "\n"
                        + "운영정책에 따라 삭제 누적 3회 시 7일 정지, 5회 시 영구 정지됩니다.",
                "/product/" + post.getId());

        if (author != null) {
            violations = author.effectiveViolationCount() + 1;
            author.setViolationCount(violations);

            if (violations >= ReportService.BAN_VIOLATION_THRESHOLD) {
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
            } else if (violations >= ReportService.SUSPEND_VIOLATION_THRESHOLD) {
                LocalDateTime suspendedUntil = now.plusDays(ReportService.SUSPEND_DAYS);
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

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("message", "게시글이 강제 삭제되었습니다.");
        result.put("postId", post.getId());
        result.put("postStatus", post.effectiveStatus());
        result.put("violationCount", violations);
        result.put("accountStatus",
                author != null ? author.effectiveAccountStatus() : null);
        return result;
    }

    // 계정 이용 제한 해제 + 사용자 알림
    @Transactional
    public Map<String, Object> unlockUser(Long userId) {

        if (userId == null) {
            throw new IllegalArgumentException("회원을 찾을 수 없습니다.");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "회원을 찾을 수 없습니다."));

        user.setAccountStatus("active");
        user.setSuspendedUntil(null);
        userRepository.save(user);

        createNotification(
                user.getId(),
                "account_unlocked",
                "계정 이용 제한이 해제되었어요",
                "관리자 검토로 계정 이용 제한이 해제되었어요.",
                "/notifications");

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("message", "계정 이용 제한이 해제되었습니다.");
        result.put("userId", user.getId());
        result.put("accountStatus", user.effectiveAccountStatus());
        return result;
    }

    // 1:1 문의 전체 목록 (최신순)
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getInquiries() {

        List<Inquiry> inquiries = inquiryRepository.findAllByOrderByCreatedAtDesc();
        List<Map<String, Object>> result = new ArrayList<>();

        for (Inquiry inquiry : inquiries) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", inquiry.getId());
            item.put("category", inquiry.getCategory());
            item.put("contact", inquiry.getContact());
            item.put("nickname", inquiry.getNickname());
            item.put("content", inquiry.getContent());
            item.put("status", inquiry.getStatus());
            item.put("userId", inquiry.getUserId());
            item.put("createdAt", inquiry.getCreatedAt());
            item.put("resolvedAt", inquiry.getResolvedAt());
            result.add(item);
        }

        return result;
    }

    // 가입 회원 전체 목록 (최신 가입순)
    // 보안: 비밀번호 해시, 오픈채팅 링크, 생년월일, 내부 placeholder 이메일은 내려보내지 않는다.
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getUsers() {

        List<User> users = userRepository.findAllByOrderByCreatedAtDescIdDesc();
        List<Map<String, Object>> result = new ArrayList<>();

        for (User user : users) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", user.getId());
            item.put("username", user.getUsername());
            item.put("nickname", user.getNickname());
            // placeholder 이메일(id_*@id.goodsswap)은 null, 기존 이메일 가입 회원만 실제 이메일 노출
            item.put("email", UserService.displayEmail(user));
            item.put("role", user.effectiveRole());
            item.put("createdAt", user.getCreatedAt());
            item.put("accountStatus", user.effectiveAccountStatus());
            item.put("suspendedUntil", user.getSuspendedUntil());
            item.put("violationCount", user.effectiveViolationCount());
            result.add(item);
        }

        return result;
    }

    // 1:1 문의 처리 완료 (이미 DONE이면 그대로 200 반환)
    @Transactional
    public Map<String, Object> resolveInquiry(Long inquiryId) {

        if (inquiryId == null) {
            throw new IllegalArgumentException("문의를 찾을 수 없습니다.");
        }

        Inquiry inquiry = inquiryRepository.findById(inquiryId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "문의를 찾을 수 없습니다."));

        if (!"DONE".equals(inquiry.getStatus())) {
            inquiry.setStatus("DONE");
            inquiry.setResolvedAt(LocalDateTime.now());
            inquiryRepository.save(inquiry);
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("message", "문의가 처리 완료되었습니다.");
        result.put("id", inquiry.getId());
        result.put("status", inquiry.getStatus());
        result.put("resolvedAt", inquiry.getResolvedAt());
        return result;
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
