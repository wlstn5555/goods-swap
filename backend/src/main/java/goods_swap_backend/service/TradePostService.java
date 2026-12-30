
package goods_swap_backend.service;

import goods_swap_backend.entity.TradePost;
import goods_swap_backend.repository.TradePostRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class TradePostService {

    private final TradePostRepository tradePostRepository;

    public TradePostService(TradePostRepository tradePostRepository) {
        this.tradePostRepository = tradePostRepository;
    }

    // 전체 게시글 조회
    @Transactional(readOnly = true)
    public List<TradePost> getAllPosts() {
        return tradePostRepository.findAllByOrderByCreatedAtDesc();
    }

    // 게시글 상세 조회
    @Transactional(readOnly = true)
    public TradePost getPost(Long id) {
        return tradePostRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException(
                        "게시글을 찾을 수 없습니다."));
    }

    // 회원별 게시글 조회
    @Transactional(readOnly = true)
    public List<TradePost> getPostsByUser(Long userId) {
        return tradePostRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    // 카테고리별 게시글 조회
    @Transactional(readOnly = true)
    public List<TradePost> getPostsByCategory(String category) {
        return tradePostRepository.findByCategoryOrderByCreatedAtDesc(category);
    }

    // 게시글 등록
    @Transactional
    public TradePost createPost(TradePost post, Long userId, String nickname) {
        post.setId(null);
        post.setUserId(userId);
        post.setAuthorNickname(nickname);

        return tradePostRepository.save(post);
    }

    // 게시글 수정
    @Transactional
    public TradePost updatePost(
            Long postId,
            Long userId,
            TradePost updatedPost) {

        TradePost post = getPost(postId);

        if (!post.getUserId().equals(userId)) {
            throw new IllegalArgumentException(
                    "본인이 작성한 게시글만 수정할 수 있습니다.");
        }

        post.setTitle(updatedPost.getTitle());
        post.setCategory(updatedPost.getCategory());
        post.setCondition(updatedPost.getCondition());
        post.setWanted(updatedPost.getWanted());
        post.setDescription(updatedPost.getDescription());
        post.setTradeMethod(updatedPost.getTradeMethod());
        post.setShippingMethod(updatedPost.getShippingMethod());
        post.setLocation(updatedPost.getLocation());
        post.setImages(updatedPost.getImages());

        return tradePostRepository.save(post);
    }

    // 게시글 삭제
    @Transactional
    public void deletePost(Long postId, Long userId) {
        TradePost post = getPost(postId);

        if (!post.getUserId().equals(userId)) {
            throw new IllegalArgumentException(
                    "본인이 작성한 게시글만 삭제할 수 있습니다.");
        }

        tradePostRepository.delete(post);
    }
}
