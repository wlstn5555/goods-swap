
package goods_swap_backend.service;

import goods_swap_backend.entity.TradeApplication;
import goods_swap_backend.entity.TradeMatch;
import goods_swap_backend.entity.TradePost;
import goods_swap_backend.repository.TradeApplicationRepository;
import goods_swap_backend.repository.TradeMatchRepository;
import goods_swap_backend.repository.TradePostRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TradeMatchService {

    private final TradeMatchRepository matchRepository;
    private final TradeApplicationRepository applicationRepository;
    private final TradePostRepository postRepository;

    public TradeMatchService(
            TradeMatchRepository matchRepository,
            TradeApplicationRepository applicationRepository,
            TradePostRepository postRepository) {

        this.matchRepository = matchRepository;
        this.applicationRepository = applicationRepository;
        this.postRepository = postRepository;
    }

    // 매칭 확정: 게시글 작성자만 가능
    @Transactional
    public TradeMatch confirmMatch(
            Long postId,
            Long applicationId,
            Long userId) {

        TradePost post = postRepository.findById(postId)
                .orElseThrow(() ->
                        new IllegalArgumentException("게시글을 찾을 수 없습니다."));

        if (!post.getUserId().equals(userId)) {
            throw new IllegalArgumentException(
                    "게시글 작성자만 매칭을 확정할 수 있습니다.");
        }

        if (matchRepository.existsByPostId(postId)) {
            throw new IllegalStateException(
                    "이미 매칭이 완료된 게시글입니다.");
        }

        TradeApplication selected = applicationRepository
                .findById(applicationId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "선택한 신청을 찾을 수 없습니다."));

        if (!selected.getPostId().equals(postId)) {
            throw new IllegalArgumentException(
                    "해당 게시글의 신청이 아닙니다.");
        }

        if (!"pending".equals(selected.getStatus())) {
            throw new IllegalStateException(
                    "선택할 수 없는 신청입니다.");
        }

        selected.setStatus("accepted");

        var applications =
                applicationRepository.findByPostIdOrderByCreatedAtDesc(postId);

        for (TradeApplication application : applications) {
            if (!application.getId().equals(applicationId)) {
                application.setStatus("rejected");
            }
        }

        TradeMatch match = new TradeMatch();
        match.setPostId(postId);
        match.setApplicationId(applicationId);

        return matchRepository.save(match);
    }

    // 매칭 정보 조회: 게시글 작성자 또는 선택된 신청자만 가능
    @Transactional(readOnly = true)
    public TradeMatch getMatchByPostId(Long postId, Long userId) {

        TradePost post = postRepository.findById(postId)
                .orElseThrow(() ->
                        new IllegalArgumentException("게시글을 찾을 수 없습니다."));

        TradeMatch match = matchRepository.findByPostId(postId)
                .orElse(null);

        if (match == null) {
            return null;
        }

        TradeApplication application = applicationRepository
                .findById(match.getApplicationId())
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "매칭된 신청을 찾을 수 없습니다."));

        boolean isOwner = post.getUserId().equals(userId);
        boolean isApplicant = application.getUserId().equals(userId);

        if (!isOwner && !isApplicant) {
            throw new IllegalArgumentException(
                    "매칭 정보 조회 권한이 없습니다.");
        }

        return match;
    }
}
