package goods_swap_backend.repository;

import goods_swap_backend.entity.Inquiry;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface InquiryRepository extends JpaRepository<Inquiry, Long> {

    // 전체 1:1 문의 (최신순)
    List<Inquiry> findAllByOrderByCreatedAtDesc();
}
