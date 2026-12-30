
package goods_swap_backend.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "trade_matches", uniqueConstraints = {
        @UniqueConstraint(name = "uk_trade_match_post", columnNames = "post_id")
})
public class TradeMatch {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "post_id", nullable = false)
    private Long postId;

    @Column(name = "application_id", nullable = false)
    private Long applicationId;

    // 거래 상태: matched(매칭 완료) / completed(거래 완료)
    // 기존 데이터는 NULL일 수 있으므로 서비스에서 null-safe로 처리한다.
    @Column(length = 20)
    private String status = "matched";

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    // 게시글 작성자(owner) 쪽 운송장 정보
    @Column(name = "owner_tracking_carrier", length = 40)
    private String ownerTrackingCarrier;

    @Column(name = "owner_tracking_number", length = 60)
    private String ownerTrackingNumber;

    // 매칭된 신청자(applicant) 쪽 운송장 정보
    @Column(name = "applicant_tracking_carrier", length = 40)
    private String applicantTrackingCarrier;

    @Column(name = "applicant_tracking_number", length = 60)
    private String applicantTrackingNumber;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public TradeMatch() {
    }

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }

        if (status == null || status.isBlank()) {
            status = "matched";
        }
    }

    public Long getId() {
        return id;
    }

    public Long getPostId() {
        return postId;
    }

    public void setPostId(Long postId) {
        this.postId = postId;
    }

    public Long getApplicationId() {
        return applicationId;
    }

    public void setApplicationId(Long applicationId) {
        this.applicationId = applicationId;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public LocalDateTime getCompletedAt() {
        return completedAt;
    }

    public void setCompletedAt(LocalDateTime completedAt) {
        this.completedAt = completedAt;
    }

    public String getOwnerTrackingCarrier() {
        return ownerTrackingCarrier;
    }

    public void setOwnerTrackingCarrier(String ownerTrackingCarrier) {
        this.ownerTrackingCarrier = ownerTrackingCarrier;
    }

    public String getOwnerTrackingNumber() {
        return ownerTrackingNumber;
    }

    public void setOwnerTrackingNumber(String ownerTrackingNumber) {
        this.ownerTrackingNumber = ownerTrackingNumber;
    }

    public String getApplicantTrackingCarrier() {
        return applicantTrackingCarrier;
    }

    public void setApplicantTrackingCarrier(String applicantTrackingCarrier) {
        this.applicantTrackingCarrier = applicantTrackingCarrier;
    }

    public String getApplicantTrackingNumber() {
        return applicantTrackingNumber;
    }

    public void setApplicantTrackingNumber(String applicantTrackingNumber) {
        this.applicantTrackingNumber = applicantTrackingNumber;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    // 기존 DB row의 NULL 값을 안전하게 처리하는 도우미들 (JSON에는 노출되지 않음)
    public String effectiveStatus() {
        return (status == null || status.isBlank()) ? "matched" : status;
    }

    public boolean hasCompleted() {
        return "completed".equals(effectiveStatus());
    }
}
