
package goods_swap_backend.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 30)
    private String nickname;

    @Column(nullable = false, unique = true, length = 100)
    private String email;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Column(name = "birth_date")
    private LocalDate birthDate;

    @Column(name = "profile_image", columnDefinition = "TEXT")
    private String profileImage;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    // 제재 이력: 삭제 처리된 게시글 수 / 계정 상태(active, suspended, banned) / 정지 해제 시각
    // 기존 데이터는 NULL일 수 있으므로 서비스에서 null-safe로 처리한다.
    @Column(name = "violation_count")
    private Integer violationCount = 0;

    @Column(name = "account_status", length = 20)
    private String accountStatus = "active";

    @Column(name = "suspended_until")
    private LocalDateTime suspendedUntil;

    // 권한: USER(일반 회원) / ADMIN(관리자)
    // 기존 DB row는 NULL일 수 있으므로 effectiveRole()으로 "USER" 취급한다.
    @Column(length = 20)
    private String role = "USER";

    // 카카오 OAuth2 로그인 식별자 (카카오 회원이 아니면 NULL)
    @Column(name = "kakao_id", unique = true, length = 64)
    private String kakaoId;

    // 로그인 방식: local(이메일) / kakao
    // 기존 DB row는 NULL일 수 있으므로 effectiveLoginProvider()로 "local" 취급한다.
    @Column(name = "login_provider", length = 20)
    private String loginProvider = "local";

    public User() {
    }

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }

        if (loginProvider == null || loginProvider.isBlank()) {
            loginProvider = "local";
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getNickname() {
        return nickname;
    }

    public void setNickname(String nickname) {
        this.nickname = nickname;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    public LocalDate getBirthDate() {
        return birthDate;
    }

    public void setBirthDate(LocalDate birthDate) {
        this.birthDate = birthDate;
    }

    public String getProfileImage() {
        return profileImage;
    }

    public void setProfileImage(String profileImage) {
        this.profileImage = profileImage;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public Integer getViolationCount() {
        return violationCount;
    }

    public void setViolationCount(Integer violationCount) {
        this.violationCount = violationCount;
    }

    public String getAccountStatus() {
        return accountStatus;
    }

    public void setAccountStatus(String accountStatus) {
        this.accountStatus = accountStatus;
    }

    public LocalDateTime getSuspendedUntil() {
        return suspendedUntil;
    }

    public void setSuspendedUntil(LocalDateTime suspendedUntil) {
        this.suspendedUntil = suspendedUntil;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public String getKakaoId() {
        return kakaoId;
    }

    public void setKakaoId(String kakaoId) {
        this.kakaoId = kakaoId;
    }

    public String getLoginProvider() {
        return loginProvider;
    }

    public void setLoginProvider(String loginProvider) {
        this.loginProvider = loginProvider;
    }

    public String effectiveLoginProvider() {
        return (loginProvider == null || loginProvider.isBlank())
                ? "local"
                : loginProvider;
    }

    // 기존 DB row의 NULL 값을 안전하게 처리하는 도우미들 (JSON에는 노출되지 않음)
    public String effectiveAccountStatus() {
        return (accountStatus == null || accountStatus.isBlank())
                ? "active"
                : accountStatus;
    }

    public int effectiveViolationCount() {
        return violationCount == null ? 0 : violationCount;
    }

    public String effectiveRole() {
        return (role != null && "ADMIN".equalsIgnoreCase(role.trim()))
                ? "ADMIN"
                : "USER";
    }

    public boolean isAdmin() {
        return "ADMIN".equals(effectiveRole());
    }
}
