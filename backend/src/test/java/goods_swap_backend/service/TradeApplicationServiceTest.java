package goods_swap_backend.service;

import goods_swap_backend.entity.TradeApplication;
import goods_swap_backend.entity.TradeMatch;
import goods_swap_backend.entity.TradePost;
import goods_swap_backend.entity.User;
import goods_swap_backend.repository.TradeApplicationRepository;
import goods_swap_backend.repository.TradeMatchRepository;
import goods_swap_backend.repository.TradePostRepository;
import goods_swap_backend.repository.UserRepository;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TradeApplicationServiceTest {

    @Mock
    private TradeApplicationRepository applicationRepository;

    @Mock
    private TradePostRepository postRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private TradeMatchRepository matchRepository;

    @InjectMocks
    private TradeApplicationService applicationService;

    private TradePost createPost(Long postId, Long authorId) {
        TradePost post = new TradePost();
        post.setId(postId);
        post.setUserId(authorId);
        post.setAuthorNickname("작성자");
        post.setTitle("치이카와 인형 교환");
        post.setStatus("active");
        return post;
    }

    private User createUser(Long userId, String accountStatus) {
        User user = new User();
        user.setId(userId);
        user.setNickname("신청자");
        user.setAccountStatus(accountStatus);
        return user;
    }

    private TradeApplication createApplication(
            Long applicationId,
            Long postId,
            Long userId,
            String status) {
        TradeApplication application = new TradeApplication();
        application.setId(applicationId);
        application.setPostId(postId);
        application.setUserId(userId);
        application.setNickname("신청자");
        application.setItem("쿠지 A상");
        application.setCondition("미개봉");
        application.setMessage("교환해 주세요!");
        application.setStatus(status);
        return application;
    }

    @Test
    @DisplayName("본인이 작성한 게시글에는 교환을 신청할 수 없다")
    void createApplication_rejectsOwnPost() {
        TradePost post = createPost(1L, 10L);
        when(postRepository.findById(1L)).thenReturn(Optional.of(post));

        TradeApplication request = createApplication(null, null, null, null);

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> applicationService.createApplication(
                        1L, 10L, "작성자", request));

        assertEquals(
                "본인이 작성한 게시글에는 신청할 수 없습니다.",
                exception.getMessage());
        verify(applicationRepository, never()).save(any(TradeApplication.class));
    }

    @Test
    @DisplayName("같은 게시글에 중복으로 신청할 수 없다")
    void createApplication_rejectsDuplicateApplication() {
        TradePost post = createPost(1L, 10L);
        User applicant = createUser(20L, "active");

        when(postRepository.findById(1L)).thenReturn(Optional.of(post));
        when(userRepository.findById(20L)).thenReturn(Optional.of(applicant));
        when(applicationRepository.existsByPostIdAndUserId(1L, 20L))
                .thenReturn(true);

        TradeApplication request = createApplication(null, null, null, null);

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> applicationService.createApplication(
                        1L, 20L, "신청자", request));

        assertEquals("이미 신청한 게시글입니다.", exception.getMessage());
        verify(applicationRepository, never()).save(any(TradeApplication.class));
    }

    @Test
    @DisplayName("이미 교환이 완료된 게시글에는 교환을 신청할 수 없다")
    void createApplication_rejectsCompletedPost() {
        TradePost post = createPost(1L, 10L);

        TradeMatch match = new TradeMatch();
        match.setPostId(1L);
        match.setApplicationId(5L);
        match.setStatus("completed");

        when(postRepository.findById(1L)).thenReturn(Optional.of(post));
        when(matchRepository.findByPostId(1L)).thenReturn(Optional.of(match));

        TradeApplication request = createApplication(null, null, null, null);

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> applicationService.createApplication(
                        1L, 20L, "신청자", request));

        assertEquals("이미 교환이 완료된 게시글입니다.", exception.getMessage());
        verify(applicationRepository, never()).save(any(TradeApplication.class));
    }

    @Test
    @DisplayName("매칭만 된(아직 교환 완료 전) 게시글에는 기존처럼 신청 검증이 진행된다")
    void createApplication_allowsMatchedButNotCompletedPost() {
        TradePost post = createPost(1L, 10L);
        User applicant = createUser(20L, "active");

        TradeMatch match = new TradeMatch();
        match.setPostId(1L);
        match.setApplicationId(5L);
        match.setStatus("matched");

        when(postRepository.findById(1L)).thenReturn(Optional.of(post));
        when(matchRepository.findByPostId(1L)).thenReturn(Optional.of(match));
        when(userRepository.findById(20L)).thenReturn(Optional.of(applicant));
        when(applicationRepository.existsByPostIdAndUserId(1L, 20L))
                .thenReturn(true);

        TradeApplication request = createApplication(null, null, null, null);

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> applicationService.createApplication(
                        1L, 20L, "신청자", request));

        assertEquals("이미 신청한 게시글입니다.", exception.getMessage());
    }

    @Test
    @DisplayName("게시글 작성자가 아니면 신청 목록을 조회할 수 없다")
    void getApplicationsByPost_rejectsNonAuthor() {
        TradePost post = createPost(1L, 10L);
        when(postRepository.findById(1L)).thenReturn(Optional.of(post));

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> applicationService.getApplicationsByPost(1L, 20L));

        assertEquals(
                "게시글 작성자만 신청 목록을 조회할 수 있습니다.",
                exception.getMessage());
        verify(applicationRepository, never())
                .findByPostIdOrderByCreatedAtDesc(1L);
    }

    @Test
    @DisplayName("작성자가 신청을 수락하면 나머지 신청은 자동으로 거절된다")
    void acceptApplication_acceptsSelectedAndRejectsOthers() {
        TradePost post = createPost(1L, 10L);

        TradeApplication first = createApplication(1L, 1L, 20L, "pending");
        TradeApplication second = createApplication(2L, 1L, 21L, "pending");
        TradeApplication third = createApplication(3L, 1L, 22L, "pending");

        when(postRepository.findById(1L)).thenReturn(Optional.of(post));
        when(applicationRepository.findByPostIdOrderByCreatedAtDesc(1L))
                .thenReturn(List.of(first, second, third));

        TradeApplication accepted = applicationService.acceptApplication(
                1L, 2L, 10L);

        assertEquals(2L, accepted.getId());
        assertEquals("accepted", accepted.getStatus());
        assertEquals("rejected", first.getStatus());
        assertEquals("rejected", third.getStatus());
    }
}
