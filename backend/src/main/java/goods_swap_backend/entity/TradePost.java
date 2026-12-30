
package goods_swap_backend.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "trade_posts")
public class TradePost {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "author_nickname", nullable = false, length = 30)
    private String authorNickname;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, length = 50)
    private String category;

    @Column(nullable = false, length = 50)
    private String condition;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String wanted;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "trade_method", nullable = false, length = 50)
    private String tradeMethod;

    @Column(name = "shipping_method", length = 50)
    private String shippingMethod;

    @Column(length = 200)
    private String location;

    @Column(name = "images", columnDefinition = "TEXT")
    private String images;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    // 운영 상태: active(정상) / hidden(숨김) / deleted(삭제)
    // 기존 데이터는 NULL일 수 있으므로 서비스에서 null-safe로 처리한다.
    @Column(length = 20)
    private String status = "active";

    @Column(name = "report_count")
    private Integer reportCount = 0;

    @Column(name = "moderation_reason", columnDefinition = "TEXT")
    private String moderationReason;

    @Column(name = "moderated_at")
    private LocalDateTime moderatedAt;

    // 응답용 파생 값: 연결된 교환 매칭이 완료(completed)되었는지 여부
    // (trade_matches.status = "completed", DB 컬럼이 아닌 @Transient 값)
    @Transient
    private boolean tradeCompleted;

    // 응답용 파생 값: 이 게시글에 실제 DB에 저장된 교환 신청 건수
    // (trade_applications 행 수, DB 컬럼이 아닌 @Transient 값)
    @Transient
    private int applicationCount;

    // 응답용 파생 값: 작성자 User의 최신 프로필 사진 (users.profile_image)
    // (DB 컬럼이 아닌 @Transient 값 — 조회 시 AuthorProfileSyncService가 최신 값으로 채운다)
    @Transient
    private String authorProfileImage;

    public TradePost() {
    }

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getAuthorNickname() {
        return authorNickname;
    }

    public void setAuthorNickname(String authorNickname) {
        this.authorNickname = authorNickname;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getCondition() {
        return condition;
    }

    public void setCondition(String condition) {
        this.condition = condition;
    }

    public String getWanted() {
        return wanted;
    }

    public void setWanted(String wanted) {
        this.wanted = wanted;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getTradeMethod() {
        return tradeMethod;
    }

    public void setTradeMethod(String tradeMethod) {
        this.tradeMethod = tradeMethod;
    }

    public String getShippingMethod() {
        return shippingMethod;
    }

    public void setShippingMethod(String shippingMethod) {
        this.shippingMethod = shippingMethod;
    }

    public String getLocation() {
        return location;
    }

    public void setLocation(String location) {
        this.location = location;
    }

    public String getImages() {
        return images;
    }

    public void setImages(String images) {
        this.images = images;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Integer getReportCount() {
        return reportCount;
    }

    public void setReportCount(Integer reportCount) {
        this.reportCount = reportCount;
    }

    public String getModerationReason() {
        return moderationReason;
    }

    public void setModerationReason(String moderationReason) {
        this.moderationReason = moderationReason;
    }

    public LocalDateTime getModeratedAt() {
        return moderatedAt;
    }

    public void setModeratedAt(LocalDateTime moderatedAt) {
        this.moderatedAt = moderatedAt;
    }

    public boolean isTradeCompleted() {
        return tradeCompleted;
    }

    public void setTradeCompleted(boolean tradeCompleted) {
        this.tradeCompleted = tradeCompleted;
    }

    public int getApplicationCount() {
        return applicationCount;
    }

    public void setApplicationCount(int applicationCount) {
        this.applicationCount = applicationCount;
    }

    public String getAuthorProfileImage() {
        return authorProfileImage;
    }

    public void setAuthorProfileImage(String authorProfileImage) {
        this.authorProfileImage = authorProfileImage;
    }

    // 기존 DB row의 NULL 값을 안전하게 처리하는 도우미들 (JSON에는 노출되지 않음)
    public String effectiveStatus() {
        return (status == null || status.isBlank()) ? "active" : status;
    }

    public int effectiveReportCount() {
        return reportCount == null ? 0 : reportCount;
    }

    public boolean hiddenOrDeleted() {
        String currentStatus = effectiveStatus();
        return "hidden".equals(currentStatus) || "deleted".equals(currentStatus);
    }
}
