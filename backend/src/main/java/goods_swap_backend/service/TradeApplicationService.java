
package goods_swap_backend.service;

import goods_swap_backend.entity.TradeApplication;
import goods_swap_backend.entity.TradePost;
import goods_swap_backend.repository.TradeApplicationRepository;
import goods_swap_backend.repository.TradePostRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class TradeApplicationService {

        private final TradeApplicationRepository applicationRepository;
        private final TradePostRepository postRepository;

        public TradeApplicationService(
                        TradeApplicationRepository applicationRepository,
                        TradePostRepository postRepository) {
                this.applicationRepository = applicationRepository;
                this.postRepository = postRepository;
        }

        // 특정 게시글의 신청 목록 조회
        public List<TradeApplication> getApplicationsByPost(
                        Long postId,
                        Long userId) {

                TradePost post = postRepository.findById(postId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "게시글을 찾을 수 없습니다."));

                if (!post.getUserId().equals(userId)) {
                        throw new IllegalArgumentException(
                                        "게시글 작성자만 신청 목록을 조회할 수 있습니다.");
                }

                return applicationRepository
                                .findByPostIdOrderByCreatedAtDesc(postId);
        }

        // 특정 게시글의 신청 개수 조회 (공개)
        @Transactional(readOnly = true)
        public long getApplicationCountByPost(Long postId) {
                if (!postRepository.existsById(postId)) {
                        throw new IllegalArgumentException("게시글을 찾을 수 없습니다.");
                }

                return applicationRepository.countByPostId(postId);
        }

        // 특정 사용자의 신청 목록 조회
        @Transactional(readOnly = true)
        public List<TradeApplication> getApplicationsByUser(Long userId) {
                return applicationRepository
                                .findByUserIdOrderByCreatedAtDesc(userId);
        }

        // 교환 신청 등록
        @Transactional
        public TradeApplication createApplication(
                        Long postId,
                        Long userId,
                        String nickname,
                        TradeApplication application) {

                TradePost post = postRepository.findById(postId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "게시글을 찾을 수 없습니다."));

                if (post.getUserId().equals(userId)) {
                        throw new IllegalArgumentException(
                                        "본인이 작성한 게시글에는 신청할 수 없습니다.");
                }

                if (applicationRepository.existsByPostIdAndUserId(postId, userId)) {
                        throw new IllegalArgumentException(
                                        "이미 신청한 게시글입니다.");
                }

                application.setId(null);
                application.setPostId(postId);
                application.setUserId(userId);
                application.setNickname(nickname);
                application.setStatus("pending");

                return applicationRepository.save(application);
        }

        // 신청 수락 및 나머지 신청 자동 거절
        @Transactional
        public TradeApplication acceptApplication(
                        Long postId,
                        Long applicationId,
                        Long userId) {

                TradePost post = postRepository.findById(postId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "게시글을 찾을 수 없습니다."));

                if (!post.getUserId().equals(userId)) {
                        throw new IllegalArgumentException(
                                        "게시글 작성자만 신청을 수락할 수 있습니다.");
                }

                List<TradeApplication> applications = applicationRepository
                                .findByPostIdOrderByCreatedAtDesc(postId);

                TradeApplication selected = applications.stream()
                                .filter(app -> app.getId().equals(applicationId))
                                .findFirst()
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "선택한 신청을 찾을 수 없습니다."));

                if (!"pending".equals(selected.getStatus())) {
                        throw new IllegalArgumentException(
                                        "이미 처리된 신청입니다.");
                }

                for (TradeApplication application : applications) {
                        application.setStatus(
                                        application.getId().equals(applicationId)
                                                        ? "accepted"
                                                        : "rejected");
                }

                return selected;
        }

        // 신청 거절
        @Transactional
        public TradeApplication rejectApplication(
                        Long postId,
                        Long applicationId,
                        Long userId) {

                TradePost post = postRepository.findById(postId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "게시글을 찾을 수 없습니다."));

                if (!post.getUserId().equals(userId)) {
                        throw new IllegalArgumentException(
                                        "게시글 작성자만 신청을 거절할 수 있습니다.");
                }

                TradeApplication application = applicationRepository
                                .findById(applicationId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "신청을 찾을 수 없습니다."));

                if (!application.getPostId().equals(postId)) {
                        throw new IllegalArgumentException(
                                        "게시글과 신청 정보가 일치하지 않습니다.");
                }

                if (!"pending".equals(application.getStatus())) {
                        throw new IllegalArgumentException(
                                        "이미 처리된 신청입니다.");
                }

                application.setStatus("rejected");

                return application;
        }

        // 채팅방용 신청 정보 조회
        @Transactional(readOnly = true)
        public TradeApplication getApplicationForChat(
                        Long applicationId,
                        Long userId) {

                TradeApplication application = applicationRepository
                                .findById(applicationId)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "교환 신청을 찾을 수 없습니다."));

                TradePost post = postRepository.findById(application.getPostId())
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "게시글을 찾을 수 없습니다."));

                if (!"accepted".equals(application.getStatus())) {
                        throw new IllegalArgumentException(
                                        "매칭이 완료된 신청만 채팅할 수 있습니다.");
                }

                boolean isOwner = post.getUserId().equals(userId);
                boolean isApplicant = application.getUserId().equals(userId);

                if (!isOwner && !isApplicant) {
                        throw new IllegalArgumentException(
                                        "채팅방 접근 권한이 없습니다.");
                }

                return application;
        }
}
