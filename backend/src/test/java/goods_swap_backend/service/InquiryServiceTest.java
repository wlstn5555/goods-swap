package goods_swap_backend.service;

import goods_swap_backend.entity.Inquiry;
import goods_swap_backend.repository.InquiryRepository;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class InquiryServiceTest {

    @Mock
    private InquiryRepository inquiryRepository;

    @InjectMocks
    private InquiryService inquiryService;

    @Test
    @DisplayName("비로그인 문의도 접수되고 상태는 OPEN으로 저장된다")
    void createsAnonymousInquiry() {
        when(inquiryRepository.save(any(Inquiry.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        Inquiry saved = inquiryService.createInquiry(
                "ACCOUNT_FIND",
                "  open.kakao.com/o/abc  ",
                "   ",
                "  닉네임 기억나요  ",
                null);

        ArgumentCaptor<Inquiry> captor = ArgumentCaptor.forClass(Inquiry.class);
        verify(inquiryRepository).save(captor.capture());

        Inquiry inquiry = captor.getValue();
        assertEquals("ACCOUNT_FIND", inquiry.getCategory());
        assertEquals("open.kakao.com/o/abc", inquiry.getContact());
        assertNull(inquiry.getNickname());
        assertEquals("닉네임 기억나요", inquiry.getContent());
        assertEquals("OPEN", inquiry.getStatus());
        assertNull(inquiry.getUserId());
        assertEquals(saved, inquiry);
    }

    @Test
    @DisplayName("로그인 상태로 문의하면 userId가 함께 저장된다")
    void keepsUserIdWhenLoggedIn() {
        when(inquiryRepository.save(any(Inquiry.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        Inquiry saved = inquiryService.createInquiry(
                "PASSWORD_RESET",
                "user@example.com",
                "굿즈왕",
                "비밀번호를 잊어버렸어요.",
                7L);

        assertEquals(7L, saved.getUserId());
        assertEquals("굿즈왕", saved.getNickname());
        assertEquals("OPEN", saved.getStatus());
    }

    @Test
    @DisplayName("허용되지 않은 문의 유형은 거부한다")
    void rejectsInvalidCategory() {
        assertThrows(IllegalArgumentException.class,
                () -> inquiryService.createInquiry(
                        "ETC", "user@example.com", null, "내용", null));
        assertThrows(IllegalArgumentException.class,
                () -> inquiryService.createInquiry(
                        "  ", "user@example.com", null, "내용", null));
        assertThrows(IllegalArgumentException.class,
                () -> inquiryService.createInquiry(
                        null, "user@example.com", null, "내용", null));

        verify(inquiryRepository, never()).save(any(Inquiry.class));
    }

    @Test
    @DisplayName("연락처·내용 필수값과 길이 제한을 검증한다")
    void validatesRequiredFieldsAndLengths() {
        // 연락처 공백 불가 / 200자 이하
        assertThrows(IllegalArgumentException.class,
                () -> inquiryService.createInquiry(
                        "OTHER", "   ", null, "내용", null));
        assertThrows(IllegalArgumentException.class,
                () -> inquiryService.createInquiry(
                        "OTHER", "a".repeat(201), null, "내용", null));

        // 문의 내용 공백 불가 / 2000자 이하
        assertThrows(IllegalArgumentException.class,
                () -> inquiryService.createInquiry(
                        "OTHER", "user@example.com", null, "   ", null));
        assertThrows(IllegalArgumentException.class,
                () -> inquiryService.createInquiry(
                        "OTHER", "user@example.com", null, "a".repeat(2001), null));

        // 닉네임은 선택이지만 100자 이하
        assertThrows(IllegalArgumentException.class,
                () -> inquiryService.createInquiry(
                        "OTHER", "user@example.com", "a".repeat(101), "내용", null));

        verify(inquiryRepository, never()).save(any(Inquiry.class));
    }

    @Test
    @DisplayName("경계값(200자·100자·2000자)은 허용한다")
    void acceptsBoundaryLengths() {
        when(inquiryRepository.save(any(Inquiry.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        Inquiry saved = inquiryService.createInquiry(
                "REPORT",
                "a".repeat(200),
                "b".repeat(100),
                "c".repeat(2000),
                1L);

        assertEquals(200, saved.getContact().length());
        assertEquals(100, saved.getNickname().length());
        assertEquals(2000, saved.getContent().length());
    }
}
