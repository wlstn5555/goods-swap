package goods_swap_backend.service;

import goods_swap_backend.entity.User;
import goods_swap_backend.repository.UserRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserServiceLoginTest {

    private static final String NEUTRAL_MESSAGE =
            "아이디 또는 비밀번호가 올바르지 않습니다.";

    @Mock
    private UserRepository userRepository;

    private UserService userService;

    @BeforeEach
    void setUp() {
        userService = new UserService(userRepository);
    }

    @Test
    @DisplayName("없는 아이디로 로그인하면 중립적인 실패 메시지를 던진다")
    void login_unknownIdentifier_throwsNeutralMessage() {
        when(userRepository.findByUsername("nouser01"))
                .thenReturn(Optional.empty());
        when(userRepository.findByEmail("nouser01"))
                .thenReturn(Optional.empty());

        IllegalArgumentException error = assertThrows(
                IllegalArgumentException.class,
                () -> userService.login("nouser01", "some-password"));

        assertEquals(NEUTRAL_MESSAGE, error.getMessage());
    }

    @Test
    @DisplayName("비밀번호가 틀리면 아이디가 없을 때와 같은 실패 메시지를 던진다")
    void login_wrongPassword_throwsSameNeutralMessage() {
        User user = new User();
        user.setId(1L);
        user.setUsername("jindu01");
        user.setNickname("진두");
        user.setEmail(UserService.placeholderEmailFor("jindu01"));
        user.setPasswordHash(new BCryptPasswordEncoder().encode("correct-pw-123"));

        when(userRepository.findByUsername("jindu01"))
                .thenReturn(Optional.of(user));

        IllegalArgumentException error = assertThrows(
                IllegalArgumentException.class,
                () -> userService.login("jindu01", "wrong-pw-456"));

        assertEquals(NEUTRAL_MESSAGE, error.getMessage());
    }

    @Test
    @DisplayName("아이디와 비밀번호가 맞으면 회원을 반환한다")
    void login_correctCredentials_returnsUser() {
        User user = new User();
        user.setId(1L);
        user.setUsername("jindu01");
        user.setNickname("진두");
        user.setEmail(UserService.placeholderEmailFor("jindu01"));
        user.setPasswordHash(new BCryptPasswordEncoder().encode("correct-pw-123"));

        when(userRepository.findByUsername("jindu01"))
                .thenReturn(Optional.of(user));

        User result = userService.login("jindu01", "correct-pw-123");

        assertEquals(1L, result.getId());
        assertEquals("jindu01", result.getUsername());
    }
}
