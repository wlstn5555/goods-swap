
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

    // 로그인 아이디 (신규 가입: 영문 소문자·숫자·_·-, 4~20자)
    // 기존 이메일 가입 회원의 row는 username이 NULL일 수 있으므로 nullable로 두고,
    // 로그인 시 아이디(username) → 이메일(email) 순서로 조회해 기존 계정도 그대로 로그인할 수 있다.
    @Column(nullable = true, unique = true, length = 50)
    private String username;

    // 기존 이메일 가입 회원 호환용 컬럼 (DB에서는 NOT NULL + UNIQUE 유지)
    // 이메일을 받지 않는 신규 회원은 서버 내부용 placeholder("id_아이디@id.goodsswap")를
    // 저장하고 화면에는 노출하지 않는다.
    @Column(nullable = false, unique = true, length = 100)
    private String email;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Column(name = "birth_date")
    private LocalDate birthDate;

    @Column(name = "profile_image", columnDefinition = "TEXT")
    private String profileImage;

    // 카카오톡 오픈채팅 링크 (선택, https://open.kakao.com/ 로 시작하는 주소만 저장)
    // 매칭이 확정된 교환 당사자 본인과 상대방에게만 제공하며, 공개 교환터에는 노출하지 않는다.
    @Column(name = "open_chat_url", length = 255)
    private String openChatUrl;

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

    public User() {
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

    public String getNickname() {
        return nickname;
    }

    public void setNickname(String nickname) {
        this.nickname = nickname;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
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

    public String getOpenChatUrl() {
        return openChatUrl;
    }

    public void setOpenChatUrl(String openChatUrl) {
        this.openChatUrl = openChatUrl;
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
