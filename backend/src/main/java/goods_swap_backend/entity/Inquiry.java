package goods_swap_backend.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "inquiries")
public class Inquiry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // 문의 유형: ACCOUNT_FIND(아이디 찾기) / PASSWORD_RESET(비밀번호 분실) / REPORT(신고·제재) / OTHER(기타)
    @Column(nullable = false, length = 30)
    private String category;

    // 답변받을 연락처 (이메일, 카카오톡 오픈채팅 링크 등)
    @Column(nullable = false, length = 200)
    private String contact;

    // 기억나는 닉네임 / 아이디 (선택)
    @Column(length = 100)
    private String nickname;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    // 상태: OPEN(접수) / DONE(처리 완료)
    @Column(nullable = false, length = 20)
    private String status = "OPEN";

    // 로그인한 상태로 문의한 경우 회원 ID (비로그인 문의도 허용하므로 nullable)
    @Column(name = "user_id")
    private Long userId;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "resolved_at")
    private LocalDateTime resolvedAt;

    public Inquiry() {
    }

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (status == null || status.isBlank()) {
            status = "OPEN";
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getContact() {
        return contact;
    }

    public void setContact(String contact) {
        this.contact = contact;
    }

    public String getNickname() {
        return nickname;
    }

    public void setNickname(String nickname) {
        this.nickname = nickname;
    }

    public String getContent() {
        return content;
    }

    public void setContent(String content) {
        this.content = content;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getResolvedAt() {
        return resolvedAt;
    }

    public void setResolvedAt(LocalDateTime resolvedAt) {
        this.resolvedAt = resolvedAt;
    }
}
