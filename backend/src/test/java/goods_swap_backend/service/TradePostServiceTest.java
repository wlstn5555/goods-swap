package goods_swap_backend.service;

import goods_swap_backend.entity.TradeMatch;
import goods_swap_backend.entity.TradePost;
import goods_swap_backend.entity.User;
import goods_swap_backend.repository.ChatMessageRepository;
import goods_swap_backend.repository.JjimRepository;
import goods_swap_backend.repository.ReportRepository;
import goods_swap_backend.repository.TradeApplicationRepository;
import goods_swap_backend.repository.TradeMatchRepository;
import goods_swap_backend.repository.TradePostRepository;
import goods_swap_backend.repository.TradeReviewRepository;
import goods_swap_backend.repository.UserRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TradePostServiceTest {

    @Mock
    private TradePostRepository tradePostRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private KeywordAlertService keywordAlertService;

    @Mock
    private TradeMatchRepository matchRepository;

    @Mock
    private TradeApplicationRepository applicationRepository;

    @Mock
    private TradeReviewRepository tradeReviewRepository;

    @Mock
    private ChatMessageRepository chatMessageRepository;

    @Mock
    private JjimRepository jjimRepository;

    @Mock
    private ReportRepository reportRepository;

    private TradePostService tradePostService;

    @BeforeEach
    void setUp() {
        TradeCompletionService tradeCompletionService =
                new TradeCompletionService(matchRepository);
        TradeApplicationCountService tradeApplicationCountService =
                new TradeApplicationCountService(applicationRepository);
        AuthorProfileSyncService authorProfileSyncService =
                new AuthorProfileSyncService(userRepository);
        tradePostService = new TradePostService(
                tradePostRepository,
                userRepository,
                keywordAlertService,
                tradeCompletionService,
                tradeApplicationCountService,
                authorProfileSyncService,
                applicationRepository,
                matchRepository,
                tradeReviewRepository,
                chatMessageRepository,
                jjimRepository,
                reportRepository);
    }

    private TradePost createPost(Long postId, String status) {
        TradePost post = new TradePost();
        post.setId(postId);
        post.setUserId(10L);
        post.setAuthorNickname("작성자");
        post.setTitle("치이카와 인형 " + postId);
        post.setCategory("chiikawa");
        post.setStatus(status);
        return post;
    }

    private TradeMatch createMatch(Long postId, String status) {
        TradeMatch match = new TradeMatch();
        match.setPostId(postId);
        match.setApplicationId(100L + postId);
        match.setStatus(status);
        return match;
    }

    private Object[] countRow(Long postId, long count) {
        return new Object[] { postId, count };
    }

    @Test
    @DisplayName("전체 목록은 교환 완료 게시글을 계속 포함하고 숨김·삭제 게시글만 제외한다")
    void getAllPosts_keepsCompletedPostsAndExcludesHiddenDeleted() {
        TradePost active = createPost(1L, "active");
        TradePost completed = createPost(2L, "active");
        TradePost hiddenCompleted = createPost(3L, "hidden");
        TradePost deletedCompleted = createPost(4L, "deleted");

        when(tradePostRepository.findAllByOrderByCreatedAtDesc())
                .thenReturn(List.of(active, completed, hiddenCompleted, deletedCompleted));
        when(matchRepository.findByPostIdIn(anyList()))
                .thenReturn(List.of(
                        createMatch(1L, "matched"),
                        createMatch(2L, "completed"),
                        createMatch(3L, "completed"),
                        createMatch(4L, "completed")));
        when(applicationRepository.countGroupedByPostIds(anyList()))
                .thenReturn(List.<Object[]>of(countRow(1L, 3L), countRow(2L, 5L)));

        List<TradePost> result = tradePostService.getAllPosts();

        assertEquals(List.of(1L, 2L), result.stream().map(TradePost::getId).toList());
        assertFalse(result.get(0).isTradeCompleted(), "매칭 중인 게시글은 교환 완료가 아니다");
        assertTrue(result.get(1).isTradeCompleted(), "교환 완료 게시글은 tradeCompleted=true");
        assertEquals("active", result.get(1).getStatus(), "운영 상태는 그대로 active를 유지한다");
        assertEquals(3, result.get(0).getApplicationCount());
        assertEquals(5, result.get(1).getApplicationCount());
        // 숨김·삭제 게시글을 뺀 목록의 id로 한 번만 집계한다 (N+1 없음)
        verify(applicationRepository, times(1)).countGroupedByPostIds(List.of(1L, 2L));
        verify(applicationRepository, never()).countByPostId(anyLong());
    }

    @Test
    @DisplayName("카테고리 목록도 교환 완료 게시글을 포함하고 숨김·삭제 게시글만 제외한다")
    void getPostsByCategory_keepsCompletedPostsAndExcludesHiddenDeleted() {
        TradePost active = createPost(1L, "active");
        TradePost completed = createPost(2L, "active");
        TradePost hidden = createPost(3L, "hidden");

        when(tradePostRepository.findByCategoryOrderByCreatedAtDesc("chiikawa"))
                .thenReturn(List.of(active, completed, hidden));
        when(matchRepository.findByPostIdIn(anyList()))
                .thenReturn(List.of(
                        createMatch(2L, "completed"),
                        createMatch(3L, "completed")));
        when(applicationRepository.countGroupedByPostIds(anyList()))
                .thenReturn(List.<Object[]>of(countRow(2L, 1L)));

        List<TradePost> result = tradePostService.getPostsByCategory("chiikawa");

        assertEquals(List.of(1L, 2L), result.stream().map(TradePost::getId).toList());
        assertTrue(result.get(1).isTradeCompleted());
        assertEquals(0, result.get(0).getApplicationCount(), "신청이 없는 게시글은 0명");
        assertEquals(1, result.get(1).getApplicationCount());
    }

    @Test
    @DisplayName("회원별 목록도 교환 완료 게시글을 포함하고 tradeCompleted를 채운다")
    void getPostsByUser_marksCompletedPosts() {
        TradePost active = createPost(1L, "active");
        TradePost completed = createPost(2L, "active");

        when(tradePostRepository.findByUserIdOrderByCreatedAtDesc(10L))
                .thenReturn(List.of(active, completed));
        when(matchRepository.findByPostIdIn(anyList()))
                .thenReturn(List.of(createMatch(2L, "completed")));
        when(applicationRepository.countGroupedByPostIds(anyList()))
                .thenReturn(List.<Object[]>of(countRow(1L, 4L)));

        List<TradePost> result = tradePostService.getPostsByUser(10L);

        assertEquals(2, result.size());
        assertFalse(result.get(0).isTradeCompleted());
        assertTrue(result.get(1).isTradeCompleted());
        assertEquals(4, result.get(0).getApplicationCount());
        assertEquals(0, result.get(1).getApplicationCount());
    }

    @Test
    @DisplayName("상세 조회는 교환 완료 게시글도 정상 조회하며 tradeCompleted=true와 applicationCount를 채운다")
    void getPost_returnsCompletedPost() {
        TradePost completed = createPost(2L, "active");

        when(tradePostRepository.findById(2L)).thenReturn(Optional.of(completed));
        when(matchRepository.findByPostId(2L))
                .thenReturn(Optional.of(createMatch(2L, "completed")));
        when(applicationRepository.countByPostId(2L)).thenReturn(7L);

        TradePost result = tradePostService.getPost(2L);

        assertEquals(2L, result.getId());
        assertTrue(result.isTradeCompleted());
        assertEquals("active", result.getStatus());
        assertEquals(7, result.getApplicationCount());
    }

    @Test
    @DisplayName("새 게시글의 applicationCount는 0으로 시작한다")
    void createPost_startsWithZeroApplicationCount() {
        TradePost newPost = createPost(null, null);
        newPost.setWanted("우사기 인형");
        newPost.setDescription("설명");
        newPost.setCondition("새상품");
        newPost.setTradeMethod("delivery");

        when(userRepository.findById(10L)).thenReturn(Optional.empty());
        when(tradePostRepository.save(any(TradePost.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        TradePost saved = tradePostService.createPost(newPost, 10L, "작성자");

        assertEquals(0, saved.getApplicationCount());
    }

    @Test
    @DisplayName("작성자가 프로필 사진·닉네임을 변경하면 기존 게시글 목록도 최신 작성자 정보를 반환한다")
    void getAllPosts_syncsLatestAuthorProfileImageAndNickname() {
        TradePost postByUser10 = createPost(1L, "active");
        TradePost postByUser20 = createPost(2L, "active");
        postByUser20.setUserId(20L);
        postByUser20.setAuthorNickname("예전닉네임");

        User user10 = new User();
        user10.setId(10L);
        user10.setNickname("진두");
        user10.setProfileImage("data:image/png;base64,NEW10");

        User user20 = new User();
        user20.setId(20L);
        user20.setNickname("아름이");
        user20.setProfileImage("data:image/png;base64,NEW20");

        when(tradePostRepository.findAllByOrderByCreatedAtDesc())
                .thenReturn(List.of(postByUser10, postByUser20));
        when(matchRepository.findByPostIdIn(anyList()))
                .thenReturn(List.of());
        when(applicationRepository.countGroupedByPostIds(anyList()))
                .thenReturn(List.<Object[]>of());
        when(userRepository.findAllById(List.of(10L, 20L)))
                .thenReturn(List.of(user10, user20));

        List<TradePost> result = tradePostService.getAllPosts();

        assertEquals("data:image/png;base64,NEW10", result.get(0).getAuthorProfileImage());
        assertEquals("진두", result.get(0).getAuthorNickname());
        assertEquals("data:image/png;base64,NEW20", result.get(1).getAuthorProfileImage());
        assertEquals("아름이", result.get(1).getAuthorNickname());
        // 작성자 프로필을 게시글마다 따로 조회하지 않고 한 번에 조회한다 (N+1 없음)
        verify(userRepository, times(1)).findAllById(List.of(10L, 20L));
        verify(userRepository, never()).findById(anyLong());
    }

    @Test
    @DisplayName("카테고리 목록도 작성자의 최신 프로필 사진을 반환한다")
    void getPostsByCategory_syncsLatestAuthorProfileImage() {
        TradePost post = createPost(1L, "active");

        User author = new User();
        author.setId(10L);
        author.setNickname("진두");
        author.setProfileImage("data:image/png;base64,CATEGORY");

        when(tradePostRepository.findByCategoryOrderByCreatedAtDesc("chiikawa"))
                .thenReturn(List.of(post));
        when(matchRepository.findByPostIdIn(anyList()))
                .thenReturn(List.of());
        when(applicationRepository.countGroupedByPostIds(anyList()))
                .thenReturn(List.<Object[]>of());
        when(userRepository.findAllById(List.of(10L)))
                .thenReturn(List.of(author));

        List<TradePost> result = tradePostService.getPostsByCategory("chiikawa");

        assertEquals("data:image/png;base64,CATEGORY", result.get(0).getAuthorProfileImage());
        assertEquals("진두", result.get(0).getAuthorNickname());
    }

    @Test
    @DisplayName("상세 조회는 작성자의 최신 프로필 사진·닉네임을 채운다")
    void getPost_syncsLatestAuthorProfileImage() {
        TradePost post = createPost(2L, "active");

        User author = new User();
        author.setId(10L);
        author.setNickname("진두");
        author.setProfileImage("data:image/png;base64,LATEST");

        when(tradePostRepository.findById(2L)).thenReturn(Optional.of(post));
        when(matchRepository.findByPostId(2L)).thenReturn(Optional.empty());
        when(applicationRepository.countByPostId(2L)).thenReturn(0L);
        when(userRepository.findById(10L)).thenReturn(Optional.of(author));

        TradePost result = tradePostService.getPost(2L);

        assertEquals("data:image/png;base64,LATEST", result.getAuthorProfileImage());
        assertEquals("진두", result.getAuthorNickname());
    }

    @Test
    @DisplayName("상세 조회 시 작성자 회원이 없으면 기존 게시글 스냅샷 값을 유지한다")
    void getPost_keepsSnapshotWhenAuthorMissing() {
        TradePost post = createPost(3L, "active");
        post.setAuthorNickname("탈퇴닉네임");

        when(tradePostRepository.findById(3L)).thenReturn(Optional.of(post));
        when(matchRepository.findByPostId(3L)).thenReturn(Optional.empty());
        when(applicationRepository.countByPostId(3L)).thenReturn(0L);
        when(userRepository.findById(10L)).thenReturn(Optional.empty());

        TradePost result = tradePostService.getPost(3L);

        assertNull(result.getAuthorProfileImage());
        assertEquals("탈퇴닉네임", result.getAuthorNickname());
    }

    @Test
    @DisplayName("작성자는 교환 완료 게시글도 직접 삭제할 수 있다")
    void deletePost_allowsAuthorToDeleteCompletedPost() {
        TradePost completed = createPost(2L, "active");

        when(tradePostRepository.findById(2L)).thenReturn(Optional.of(completed));

        tradePostService.deletePost(2L, 10L);

        verify(tradePostRepository).delete(completed);
    }

    @Test
    @DisplayName("게시글을 삭제하면 신청·채팅·후기·매칭·찜·신고를 순서대로 정리한 뒤 게시글을 삭제한다")
    void deletePost_deletesRelatedDataInOrder() {
        TradePost post = createPost(7L, "active");

        when(tradePostRepository.findById(7L)).thenReturn(Optional.of(post));
        when(applicationRepository.findIdsByPostId(7L))
                .thenReturn(List.of(101L, 102L));

        tradePostService.deletePost(7L, 10L);

        InOrder order = inOrder(
                applicationRepository,
                chatMessageRepository,
                tradeReviewRepository,
                matchRepository,
                jjimRepository,
                reportRepository,
                tradePostRepository);

        order.verify(applicationRepository).findIdsByPostId(7L);
        order.verify(chatMessageRepository)
                .deleteByApplicationIdIn(List.of(101L, 102L));
        order.verify(tradeReviewRepository).deleteByPostId(7L);
        order.verify(matchRepository).deleteByPostId(7L);
        order.verify(applicationRepository).deleteByPostId(7L);
        order.verify(jjimRepository).deleteByPostId(7L);
        order.verify(reportRepository).deleteByPostId(7L);
        order.verify(tradePostRepository).delete(post);
    }

    @Test
    @DisplayName("신청이 없는 게시글을 삭제하면 채팅 메시지 삭제는 호출하지 않는다")
    void deletePost_skipsChatMessagesWhenNoApplications() {
        TradePost post = createPost(8L, "active");

        when(tradePostRepository.findById(8L)).thenReturn(Optional.of(post));
        when(applicationRepository.findIdsByPostId(8L)).thenReturn(List.of());

        tradePostService.deletePost(8L, 10L);

        verify(chatMessageRepository, never()).deleteByApplicationIdIn(anyList());
        verify(tradeReviewRepository).deleteByPostId(8L);
        verify(matchRepository).deleteByPostId(8L);
        verify(applicationRepository).deleteByPostId(8L);
        verify(jjimRepository).deleteByPostId(8L);
        verify(reportRepository).deleteByPostId(8L);
        verify(tradePostRepository).delete(post);
    }

    @Test
    @DisplayName("작성자가 아닌 사용자는 게시글을 삭제할 수 없고 연관 데이터도 지우지 않는다")
    void deletePost_rejectsNonAuthor() {
        TradePost post = createPost(7L, "active");

        when(tradePostRepository.findById(7L)).thenReturn(Optional.of(post));

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> tradePostService.deletePost(7L, 99L));

        assertEquals(TradePostService.FORBIDDEN_DELETE_MESSAGE, exception.getMessage());
        verify(tradePostRepository, never()).delete(any(TradePost.class));
        verify(applicationRepository, never()).findIdsByPostId(anyLong());
        verify(chatMessageRepository, never()).deleteByApplicationIdIn(anyList());
        verify(tradeReviewRepository, never()).deleteByPostId(anyLong());
        verify(matchRepository, never()).deleteByPostId(anyLong());
        verify(applicationRepository, never()).deleteByPostId(anyLong());
        verify(jjimRepository, never()).deleteByPostId(anyLong());
        verify(reportRepository, never()).deleteByPostId(anyLong());
    }

    @Test
    @DisplayName("없는 게시글을 삭제하려 하면 찾을 수 없음 예외가 난다")
    void deletePost_throwsWhenPostMissing() {
        when(tradePostRepository.findById(404L)).thenReturn(Optional.empty());

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> tradePostService.deletePost(404L, 10L));

        assertEquals(TradePostService.NOT_FOUND_POST_MESSAGE, exception.getMessage());
        verify(tradePostRepository, never()).delete(any(TradePost.class));
    }

    @Test
    @DisplayName("작성자가 아니면 게시글을 수정할 수 없다")
    void updatePost_rejectsNonAuthor() {
        TradePost post = createPost(7L, "active");

        when(tradePostRepository.findById(7L)).thenReturn(Optional.of(post));

        TradePost updated = createPost(7L, "active");
        updated.setTitle("바뀐 제목");

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> tradePostService.updatePost(7L, 99L, updated));

        assertEquals(TradePostService.FORBIDDEN_UPDATE_MESSAGE, exception.getMessage());
        verify(tradePostRepository, never()).save(any(TradePost.class));
    }
}
