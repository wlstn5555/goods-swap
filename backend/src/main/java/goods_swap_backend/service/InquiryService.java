package goods_swap_backend.service;

import goods_swap_backend.entity.Inquiry;
import goods_swap_backend.repository.InquiryRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;

@Service
public class InquiryService {

    public static final Set<String> ALLOWED_CATEGORIES =
            Set.of("ACCOUNT_FIND", "PASSWORD_RESET", "REPORT", "OTHER");

    public static final int CONTACT_MAX_LENGTH = 200;
    public static final int NICKNAME_MAX_LENGTH = 100;
    public static final int CONTENT_MAX_LENGTH = 2000;

    private final InquiryRepository inquiryRepository;

    public InquiryService(InquiryRepository inquiryRepository) {
        this.inquiryRepository = inquiryRepository;
    }

    // 비로그인도 작성 가능한 1:1 문의 접수 (userId는 로그인 상태일 때만 전달)
    @Transactional
    public Inquiry createInquiry(
            String category,
            String contact,
            String nickname,
            String content,
            Long userId) {

        String trimmedCategory = category == null ? "" : category.trim();

        if (trimmedCategory.isEmpty()) {
            throw new IllegalArgumentException("문의 유형을 선택해 주세요.");
        }

        if (!ALLOWED_CATEGORIES.contains(trimmedCategory)) {
            throw new IllegalArgumentException("올바르지 않은 문의 유형입니다.");
        }

        String trimmedContact = contact == null ? "" : contact.trim();

        if (trimmedContact.isEmpty()) {
            throw new IllegalArgumentException("답변받을 연락처를 입력해 주세요.");
        }

        if (trimmedContact.length() > CONTACT_MAX_LENGTH) {
            throw new IllegalArgumentException("연락처는 200자 이하로 입력해 주세요.");
        }

        String trimmedContent = content == null ? "" : content.trim();

        if (trimmedContent.isEmpty()) {
            throw new IllegalArgumentException("문의 내용을 입력해 주세요.");
        }

        if (trimmedContent.length() > CONTENT_MAX_LENGTH) {
            throw new IllegalArgumentException("문의 내용은 2000자 이하로 입력해 주세요.");
        }

        String trimmedNickname = nickname == null ? "" : nickname.trim();

        if (trimmedNickname.length() > NICKNAME_MAX_LENGTH) {
            throw new IllegalArgumentException("기억나는 닉네임 / 아이디는 100자 이하로 입력해 주세요.");
        }

        Inquiry inquiry = new Inquiry();
        inquiry.setCategory(trimmedCategory);
        inquiry.setContact(trimmedContact);
        inquiry.setNickname(trimmedNickname.isEmpty() ? null : trimmedNickname);
        inquiry.setContent(trimmedContent);
        inquiry.setStatus("OPEN");
        inquiry.setUserId(userId);

        return inquiryRepository.save(inquiry);
    }
}
