package goods_swap_backend.service;

import goods_swap_backend.entity.TradeApplication;
import goods_swap_backend.entity.TradePost;
import goods_swap_backend.entity.TradeReview;
import goods_swap_backend.entity.User;
import goods_swap_backend.repository.UserRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthorProfileSyncServiceTest {

    @Mock
    private UserRepository userRepository;

    private AuthorProfileSyncService authorProfileSyncService;

    @BeforeEach
    void setUp() {
        authorProfileSyncService = new AuthorProfileSyncService(userRepository);
    }

    private TradePost createPost(Long postId, Long userId, String nickname) {
        TradePost post = new TradePost();
        post.setId(postId);
        post.setUserId(userId);
        post.setAuthorNickname(nickname);
        return post;
    }

    private User createUser(Long userId, String nickname, String profileImage) {
        User user = new User();
        user.setId(userId);
        user.setNickname(nickname);
        user.setProfileImage(profileImage);
        return user;
    }

    private TradeApplication createApplication(
            Long applicationId,
            Long userId,
            String nickname) {
        TradeApplication application = new TradeApplication();
        application.setId(applicationId);
        application.setPostId(1L);
        application.setUserId(userId);
        application.setNickname(nickname);
        return application;
    }

    private TradeReview createReview(Long reviewId, Long reviewerId, String nickname) {
        TradeReview review = new TradeReview();
        review.setId(reviewId);
        review.setReviewerId(reviewerId);
        review.setReviewerNickname(nickname);
        return review;
    }

    @Test
    @DisplayName("게시글 목록은 최신 프로필 사진·닉네임을 한 번의 회원 조회로 채운다")
    void syncAuthorProfiles_fillsLatestProfileImageAndNicknameInOneQuery() {
        TradePost post1 = createPost(1L, 10L, "예전닉네임1");
        TradePost post2 = createPost(2L, 20L, "예전닉네임2");
        TradePost post3 = createPost(3L, 10L, "예전닉네임1");

        when(userRepository.findAllById(List.of(10L, 20L)))
                .thenReturn(List.of(
                        createUser(10L, "진두", "data:image/png;base64,NEW10"),
                        createUser(20L, "아름이", "data:image/png;base64,NEW20")));

        authorProfileSyncService.syncAuthorProfiles(List.of(post1, post2, post3));

        assertEquals("data:image/png;base64,NEW10", post1.getAuthorProfileImage());
        assertEquals("진두", post1.getAuthorNickname());
        assertEquals("data:image/png;base64,NEW20", post2.getAuthorProfileImage());
        assertEquals("아름이", post2.getAuthorNickname());
        assertEquals("data:image/png;base64,NEW10", post3.getAuthorProfileImage());
        verify(userRepository, times(1)).findAllById(List.of(10L, 20L));
        verify(userRepository, never()).findById(10L);
        verify(userRepository, never()).findById(20L);
    }

    @Test
    @DisplayName("탈퇴 등으로 회원이 없으면 기존 게시글 스냅샷 값을 유지한다")
    void syncAuthorProfiles_keepsSnapshotWhenUserMissing() {
        TradePost post = createPost(1L, 30L, "탈퇴닉네임");
        post.setAuthorProfileImage("data:image/png;base64,OLD");

        when(userRepository.findAllById(List.of(30L))).thenReturn(List.of());

        authorProfileSyncService.syncAuthorProfiles(List.of(post));

        assertEquals("data:image/png;base64,OLD", post.getAuthorProfileImage());
        assertEquals("탈퇴닉네임", post.getAuthorNickname());
    }

    @Test
    @DisplayName("프로필 사진을 삭제한 회원의 게시글은 기본 이미지(null)로 채운다")
    void syncAuthorProfiles_clearsImageWhenUserRemovedProfileImage() {
        TradePost post = createPost(1L, 10L, "진두");
        post.setAuthorProfileImage("data:image/png;base64,OLD");

        when(userRepository.findAllById(List.of(10L)))
                .thenReturn(List.of(createUser(10L, "진두", "  ")));

        authorProfileSyncService.syncAuthorProfiles(List.of(post));

        assertNull(post.getAuthorProfileImage());
        assertEquals("진두", post.getAuthorNickname());
    }

    @Test
    @DisplayName("게시글 단건은 작성자 최신 정보로 채운다")
    void syncAuthorProfile_fillsLatestProfileImageForSinglePost() {
        TradePost post = createPost(1L, 10L, "예전닉네임");

        when(userRepository.findById(10L))
                .thenReturn(Optional.of(createUser(10L, "진두", "data:image/png;base64,LATEST")));

        authorProfileSyncService.syncAuthorProfile(post);

        assertEquals("data:image/png;base64,LATEST", post.getAuthorProfileImage());
        assertEquals("진두", post.getAuthorNickname());
    }

    @Test
    @DisplayName("신청 목록은 신청자의 최신 프로필 사진·닉네임을 한 번의 회원 조회로 채운다")
    void syncApplicantProfiles_fillsLatestProfileImageAndNicknameInOneQuery() {
        TradeApplication first = createApplication(1L, 10L, "예전닉네임1");
        TradeApplication second = createApplication(2L, 20L, "예전닉네임2");
        TradeApplication third = createApplication(3L, 10L, "예전닉네임1");

        when(userRepository.findAllById(List.of(10L, 20L)))
                .thenReturn(List.of(
                        createUser(10L, "진두", "data:image/png;base64,NEW10"),
                        createUser(20L, "아름이", "data:image/png;base64,NEW20")));

        authorProfileSyncService.syncApplicantProfiles(List.of(first, second, third));

        assertEquals("data:image/png;base64,NEW10", first.getProfileImage());
        assertEquals("진두", first.getNickname());
        assertEquals("data:image/png;base64,NEW20", second.getProfileImage());
        assertEquals("아름이", second.getNickname());
        assertEquals("data:image/png;base64,NEW10", third.getProfileImage());
        assertEquals("진두", third.getNickname());
        verify(userRepository, times(1)).findAllById(List.of(10L, 20L));
        verify(userRepository, never()).findById(10L);
        verify(userRepository, never()).findById(20L);
    }

    @Test
    @DisplayName("신청 목록에서 회원이 없으면 기존 스냅샷을 유지하고, 프사가 비었으면 기본 이미지(null)로 채운다")
    void syncApplicantProfiles_keepsSnapshotWhenMissingAndClearsRemovedImage() {
        TradeApplication withdrawn = createApplication(1L, 30L, "탈퇴닉네임");
        withdrawn.setProfileImage("data:image/png;base64,OLD");
        TradeApplication removedImage = createApplication(2L, 10L, "진두");
        removedImage.setProfileImage("data:image/png;base64,OLD");

        when(userRepository.findAllById(List.of(30L, 10L)))
                .thenReturn(List.of(createUser(10L, "진두", "  ")));

        authorProfileSyncService.syncApplicantProfiles(List.of(withdrawn, removedImage));

        assertEquals("data:image/png;base64,OLD", withdrawn.getProfileImage());
        assertEquals("탈퇴닉네임", withdrawn.getNickname());
        assertNull(removedImage.getProfileImage());
        assertEquals("진두", removedImage.getNickname());
    }

    @Test
    @DisplayName("신청 단건은 신청자의 최신 프로필 사진·닉네임으로 채운다")
    void syncApplicantProfile_fillsLatestProfileForSingleApplication() {
        TradeApplication application = createApplication(1L, 10L, "예전닉네임");

        when(userRepository.findById(10L))
                .thenReturn(Optional.of(createUser(10L, "진두", "data:image/png;base64,LATEST")));

        authorProfileSyncService.syncApplicantProfile(application);

        assertEquals("data:image/png;base64,LATEST", application.getProfileImage());
        assertEquals("진두", application.getNickname());
    }

    @Test
    @DisplayName("후기 목록은 작성자의 최신 닉네임을 한 번의 회원 조회로 채운다")
    void syncReviewerNicknames_fillsLatestNicknameInOneQuery() {
        TradeReview first = createReview(1L, 10L, "예전닉네임1");
        TradeReview second = createReview(2L, 20L, "예전닉네임2");
        TradeReview third = createReview(3L, 10L, "예전닉네임1");

        when(userRepository.findAllById(List.of(10L, 20L)))
                .thenReturn(List.of(
                        createUser(10L, "진두", null),
                        createUser(20L, "아름이", null)));

        authorProfileSyncService.syncReviewerNicknames(List.of(first, second, third));

        assertEquals("진두", first.getReviewerNickname());
        assertEquals("아름이", second.getReviewerNickname());
        assertEquals("진두", third.getReviewerNickname());
        verify(userRepository, times(1)).findAllById(List.of(10L, 20L));
        verify(userRepository, never()).findById(10L);
        verify(userRepository, never()).findById(20L);
    }

    @Test
    @DisplayName("후기 작성자가 탈퇴 등으로 없으면 후기에 저장된 스냅샷 닉네임을 유지한다")
    void syncReviewerNicknames_keepsSnapshotWhenUserMissing() {
        TradeReview review = createReview(1L, 30L, "탈퇴닉네임");

        when(userRepository.findAllById(List.of(30L))).thenReturn(List.of());

        authorProfileSyncService.syncReviewerNicknames(List.of(review));

        assertEquals("탈퇴닉네임", review.getReviewerNickname());
    }
}
