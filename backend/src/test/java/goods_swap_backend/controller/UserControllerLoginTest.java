package goods_swap_backend.controller;

import goods_swap_backend.service.JwtService;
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
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserControllerLoginTest {

    @Mock
    private UserService userService;

    @Mock
    private JwtService jwtService;

    private UserController controller;

    @BeforeEach
    void setUp() {
        controller = new UserController(userService, jwtService);
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> body(ResponseEntity<?> response) {
        return (Map<String, Object>) response.getBody();
    }

    @Test
    @DisplayName("로그인 실패 시 401과 중립적인 오류 메시지를 반환한다")
    void login_wrongCredentials_returns401WithNeutralMessage() {
        when(userService.login("jindu01", "wrong-pw"))
                .thenThrow(new IllegalArgumentException(
                        "아이디 또는 비밀번호가 올바르지 않습니다."));

        ResponseEntity<?> response = controller.login(
                Map.of("username", "jindu01", "password", "wrong-pw"));

        assertEquals(HttpStatus.UNAUTHORIZED, response.getStatusCode());
        assertEquals("아이디 또는 비밀번호가 올바르지 않습니다.",
                body(response).get("message"));
        verify(jwtService, never()).generateToken(anyString());
    }

    @Test
    @DisplayName("아이디나 비밀번호가 비어 있으면 400을 반환한다")
    void login_blankFields_returns400() {
        ResponseEntity<?> response = controller.login(
                Map.of("username", "jindu01", "password", ""));

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertEquals("아이디와 비밀번호를 입력해 주세요.",
                body(response).get("message"));
        verify(userService, never()).login(anyString(), anyString());
    }
}
