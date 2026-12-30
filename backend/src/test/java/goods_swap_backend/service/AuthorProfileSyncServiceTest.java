package goods_swap_backend.service;

import goods_swap_backend.entity.TradePost;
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
}
