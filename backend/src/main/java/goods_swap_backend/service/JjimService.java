package goods_swap_backend.service;

import goods_swap_backend.entity.Jjim;
import goods_swap_backend.repository.JjimRepository;
import goods_swap_backend.repository.TradePostRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class JjimService {

    public static final String NOT_FOUND_POST_MESSAGE = "게시글을 찾을 수 없습니다.";

    private final JjimRepository jjimRepository;
    private final TradePostRepository postRepository;

    public JjimService(
            JjimRepository jjimRepository,
            TradePostRepository postRepository) {
        this.jjimRepository = jjimRepository;
        this.postRepository = postRepository;
    }

    // 내가 찜한 게시글 ID 목록 (최신 찜 순)
    @Transactional(readOnly = true)
    public List<Long> getMyJjimPostIds(Long userId) {

        if (userId == null) {
            throw new IllegalArgumentException("로그인이 필요합니다.");
        }

        List<Jjim> jjims = jjimRepository
                .findByUserIdOrderByCreatedAtDesc(userId);

        List<Long> postIds = new ArrayList<>();

        for (Jjim jjim : jjims) {
            if (jjim.getPostId() != null) {
                postIds.add(jjim.getPostId());
            }
        }

        return postIds;
    }

    // 찜하기 / 찜 취소 토글
    @Transactional
    public Map<String, Object> toggleJjim(Long userId, Long postId) {

        if (userId == null) {
            throw new IllegalArgumentException("로그인이 필요합니다.");
        }

        if (postId == null || !postRepository.existsById(postId)) {
            throw new IllegalArgumentException(NOT_FOUND_POST_MESSAGE);
        }

        Jjim existing = jjimRepository
                .findByUserIdAndPostId(userId, postId)
                .orElse(null);

        boolean jjimed;

        if (existing != null) {
            jjimRepository.delete(existing);
            jjimed = false;
        } else {
            Jjim jjim = new Jjim();
            jjim.setUserId(userId);
            jjim.setPostId(postId);
            jjimRepository.save(jjim);
            jjimed = true;
        }

        long count = jjimRepository.countByPostId(postId);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("jjimed", jjimed);
        result.put("count", count);

        return result;
    }

    // 게시글 찜 개수 조회 (공개)
    @Transactional(readOnly = true)
    public long getJjimCount(Long postId) {

        if (postId == null || !postRepository.existsById(postId)) {
            throw new IllegalArgumentException(NOT_FOUND_POST_MESSAGE);
        }

        return jjimRepository.countByPostId(postId);
    }
}
