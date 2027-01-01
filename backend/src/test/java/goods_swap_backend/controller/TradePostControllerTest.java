package goods_swap_backend.controller;

import goods_swap_backend.entity.TradePost;
import goods_swap_backend.entity.User;
import goods_swap_backend.service.JwtService;
import goods_swap_backend.service.TradePostService;
import goods_swap_backend.service.UserService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TradePostControllerTest {

    @Mock
    private TradePostService tradePostService;

    @Mock
    private JwtService jwtService;

    @Mock
    private UserService userService;

    private TradePostController controller;

    private static final String AUTHORIZATION = "Bearer valid-token";

    @BeforeEach
    void setUp() {
        controller = new TradePostController(
                tradePostService,
                jwtService,
                userService);
    }

    private void stubLoggedInUser() {
        User user = new User();
        user.setId(10L);
        user.setNickname("작성자");

        when(jwtService.validateToken("valid-token")).thenReturn(true);
        when(jwtService.getEmail("valid-token")).thenReturn("author@example.com");
        when(userService.getUserInfo("author@example.com")).thenReturn(user);
    }

    @SuppressWarnings("unchecked")
    private Map<String, String> body(ResponseEntity<?> response) {
        return (Map<String, String>) response.getBody();
    }

    @Test
    @DisplayName("삭제 성공 시 200과 안내 메시지를 반환한다")
    void deletePost_returnsOk() {
        stubLoggedInUser();

        ResponseEntity<?> response = controller.deletePost(AUTHORIZATION, 7L);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals("게시글이 삭제되었습니다.", body(response).get("message"));
        verify(tradePostService).deletePost(7L, 10L);
    }

    @Test
    @DisplayName("없는 게시글 삭제 요청은 404를 반환한다")
    void deletePost_returnsNotFoundWhenMissing() {
        stubLoggedInUser();
        doThrow(new IllegalArgumentException(TradePostService.NOT_FOUND_POST_MESSAGE))
                .when(tradePostService).deletePost(404L, 10L);

        ResponseEntity<?> response = controller.deletePost(AUTHORIZATION, 404L);

        assertEquals(HttpStatus.NOT_FOUND, response.getStatusCode());
        assertEquals(TradePostService.NOT_FOUND_POST_MESSAGE, body(response).get("message"));
    }

    @Test
    @DisplayName("작성자가 아닌 사용자의 삭제 요청은 403을 반환한다")
    void deletePost_returnsForbiddenWhenNotAuthor() {
        stubLoggedInUser();
        doThrow(new IllegalArgumentException(TradePostService.FORBIDDEN_DELETE_MESSAGE))
                .when(tradePostService).deletePost(7L, 10L);

        ResponseEntity<?> response = controller.deletePost(AUTHORIZATION, 7L);

        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());
        assertEquals(TradePostService.FORBIDDEN_DELETE_MESSAGE, body(response).get("message"));
    }

    @Test
    @DisplayName("토큰 없이 삭제를 요청하면 401을 반환하고 서비스를 호출하지 않는다")
    void deletePost_returnsUnauthorizedWithoutToken() {
        ResponseEntity<?> response = controller.deletePost(null, 7L);

        assertEquals(HttpStatus.UNAUTHORIZED, response.getStatusCode());
        assertEquals("로그인이 필요합니다.", body(response).get("message"));
        verify(tradePostService, never()).deletePost(anyLong(), anyLong());
    }

    @Test
    @DisplayName("수정 성공 시 200과 수정된 게시글을 반환한다")
    void updatePost_returnsOk() {
        stubLoggedInUser();
        TradePost updated = new TradePost();
        updated.setTitle("바뀐 제목");
        when(tradePostService.updatePost(7L, 10L, updated)).thenReturn(updated);

        ResponseEntity<?> response = controller.updatePost(AUTHORIZATION, 7L, updated);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(updated, response.getBody());
    }

    @Test
    @DisplayName("없는 게시글 수정 요청은 404를 반환한다")
    void updatePost_returnsNotFoundWhenMissing() {
        stubLoggedInUser();
        when(tradePostService.updatePost(anyLong(), anyLong(), any(TradePost.class)))
                .thenThrow(new IllegalArgumentException(TradePostService.NOT_FOUND_POST_MESSAGE));

        ResponseEntity<?> response = controller.updatePost(AUTHORIZATION, 404L, new TradePost());

        assertEquals(HttpStatus.NOT_FOUND, response.getStatusCode());
        assertEquals(TradePostService.NOT_FOUND_POST_MESSAGE, body(response).get("message"));
    }

    @Test
    @DisplayName("작성자가 아닌 사용자의 수정 요청은 403을 반환한다")
    void updatePost_returnsForbiddenWhenNotAuthor() {
        stubLoggedInUser();
        when(tradePostService.updatePost(anyLong(), anyLong(), any(TradePost.class)))
                .thenThrow(new IllegalArgumentException(TradePostService.FORBIDDEN_UPDATE_MESSAGE));

        ResponseEntity<?> response = controller.updatePost(AUTHORIZATION, 7L, new TradePost());

        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());
        assertEquals(TradePostService.FORBIDDEN_UPDATE_MESSAGE, body(response).get("message"));
    }

    @Test
    @DisplayName("그 밖의 잘못된 수정 요청은 400을 반환한다")
    void updatePost_returnsBadRequestForOtherErrors() {
        stubLoggedInUser();
        when(tradePostService.updatePost(anyLong(), anyLong(), any(TradePost.class)))
                .thenThrow(new IllegalArgumentException("제목을 입력해 주세요."));

        ResponseEntity<?> response = controller.updatePost(AUTHORIZATION, 7L, new TradePost());

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertEquals("제목을 입력해 주세요.", body(response).get("message"));
    }
}
