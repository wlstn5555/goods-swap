package goods_swap_backend.service;

import goods_swap_backend.entity.TradeApplication;
import goods_swap_backend.entity.TradePost;
import goods_swap_backend.entity.TradeReview;
import goods_swap_backend.entity.User;
import goods_swap_backend.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

// 응답에 담기는 작성자·신청자·후기 작성자 프로필 정보를 게시글/신청/후기에 저장된
// 시점 스냅샷 대신 users 테이블의 최신 값으로 채운다.
// 목록은 userRepository.findAllById 1회 조회로 N+1 없이 채운다.
// 조회 메서드는 @Transactional(readOnly = true)에서 실행되므로 영속 엔티티의
// 닉네임을 최신 값으로 덮어써도 DB로 flush(update)되지 않는다.
@Service
public class AuthorProfileSyncService {

    private final UserRepository userRepository;

    public AuthorProfileSyncService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    // 게시글 단건의 작성자 최신 프로필 사진·닉네임을 채운다.
    @Transactional(readOnly = true)
    public void syncAuthorProfile(TradePost post) {
        if (post == null || post.getUserId() == null) {
            return;
        }

        User user = userRepository.findById(post.getUserId()).orElse(null);

        // 탈퇴·없는 회원이면 기존 게시글 스냅샷 값을 그대로 둔다.
        if (user != null) {
            applyUserToPost(post, user);
        }
    }

    // 게시글 목록의 작성자 최신 프로필 사진·닉네임을 한 번의 조회로 채운다.
    @Transactional(readOnly = true)
    public void syncAuthorProfiles(List<TradePost> posts) {
        if (posts == null || posts.isEmpty()) {
            return;
        }

        List<Long> userIds = posts.stream()
                .map(TradePost::getUserId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();

        if (userIds.isEmpty()) {
            return;
        }

        Map<Long, User> usersById = loadUsersById(userIds);

        for (TradePost post : posts) {
            User user = post.getUserId() == null
                    ? null
                    : usersById.get(post.getUserId());

            // 탈퇴·없는 회원이면 기존 게시글 스냅샷 값을 그대로 둔다.
            if (user != null) {
                applyUserToPost(post, user);
            }
        }
    }

    // 교환 신청 단건의 신청자 최신 프로필 사진·닉네임을 채운다.
    @Transactional(readOnly = true)
    public void syncApplicantProfile(TradeApplication application) {
        if (application == null || application.getUserId() == null) {
            return;
        }

        User user = userRepository.findById(application.getUserId()).orElse(null);

        // 탈퇴·없는 회원이면 기존 신청 스냅샷 값을 그대로 둔다.
        if (user != null) {
            applyUserToApplication(application, user);
        }
    }

    // 교환 신청 목록의 신청자 최신 프로필 사진·닉네임을 한 번의 조회로 채운다.
    @Transactional(readOnly = true)
    public void syncApplicantProfiles(List<TradeApplication> applications) {
        if (applications == null || applications.isEmpty()) {
            return;
        }

        List<Long> userIds = applications.stream()
                .map(TradeApplication::getUserId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();

        if (userIds.isEmpty()) {
            return;
        }

        Map<Long, User> usersById = loadUsersById(userIds);

        for (TradeApplication application : applications) {
            User user = application.getUserId() == null
                    ? null
                    : usersById.get(application.getUserId());

            // 탈퇴·없는 회원이면 기존 신청 스냅샷 값을 그대로 둔다.
            if (user != null) {
                applyUserToApplication(application, user);
            }
        }
    }

    // 교환 후기 목록의 작성자 최신 닉네임을 한 번의 조회로 채운다.
    @Transactional(readOnly = true)
    public void syncReviewerNicknames(List<TradeReview> reviews) {
        if (reviews == null || reviews.isEmpty()) {
            return;
        }

        List<Long> reviewerIds = reviews.stream()
                .map(TradeReview::getReviewerId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();

        if (reviewerIds.isEmpty()) {
            return;
        }

        Map<Long, User> usersById = loadUsersById(reviewerIds);

        for (TradeReview review : reviews) {
            User user = review.getReviewerId() == null
                    ? null
                    : usersById.get(review.getReviewerId());

            // 탈퇴·없는 회원이면 기존 후기 스냅샷 닉네임을 그대로 둔다.
            if (user != null
                    && user.getNickname() != null
                    && !user.getNickname().isBlank()) {
                review.setReviewerNickname(user.getNickname());
            }
        }
    }

    // 회원 여러 명을 findAllById 1회로 조회해 id 기준 Map으로 돌려준다.
    private Map<Long, User> loadUsersById(List<Long> userIds) {
        Map<Long, User> usersById = new HashMap<>();

        for (User user : userRepository.findAllById(userIds)) {
            if (user != null && user.getId() != null) {
                usersById.put(user.getId(), user);
            }
        }

        return usersById;
    }

    private void applyUserToPost(TradePost post, User user) {
        String profileImage = user.getProfileImage();

        if (profileImage == null || profileImage.isBlank()) {
            post.setAuthorProfileImage(null);
        } else {
            post.setAuthorProfileImage(profileImage);
        }

        if (user.getNickname() != null && !user.getNickname().isBlank()) {
            post.setAuthorNickname(user.getNickname());
        }
    }

    private void applyUserToApplication(TradeApplication application, User user) {
        String profileImage = user.getProfileImage();

        if (profileImage == null || profileImage.isBlank()) {
            application.setProfileImage(null);
        } else {
            application.setProfileImage(profileImage);
        }

        if (user.getNickname() != null && !user.getNickname().isBlank()) {
            application.setNickname(user.getNickname());
        }
    }
}
