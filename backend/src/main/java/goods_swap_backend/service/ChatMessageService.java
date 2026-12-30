package goods_swap_backend.service;

import goods_swap_backend.entity.ChatMessage;
import goods_swap_backend.entity.TradeApplication;
import goods_swap_backend.entity.TradePost;
import goods_swap_backend.entity.User;
import goods_swap_backend.repository.ChatMessageRepository;
import goods_swap_backend.repository.TradeApplicationRepository;
import goods_swap_backend.repository.TradePostRepository;
import goods_swap_backend.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ChatMessageService {

    public static final int MAX_MESSAGE_LENGTH = 1000;

    public static final String NOT_FOUND_APPLICATION_MESSAGE =
            "교환 신청을 찾을 수 없습니다.";
    public static final String NOT_FOUND_POST_MESSAGE =
            "게시글을 찾을 수 없습니다.";
    public static final String NOT_MATCHED_MESSAGE =
            "매칭이 완료된 신청만 채팅할 수 있습니다.";
    public static final String FORBIDDEN_MESSAGE =
            "채팅방 접근 권한이 없습니다.";

    private final ChatMessageRepository chatMessageRepository;
    private final TradeApplicationRepository applicationRepository;
    private final TradePostRepository postRepository;
    private final UserRepository userRepository;

    public ChatMessageService(
            ChatMessageRepository chatMessageRepository,
            TradeApplicationRepository applicationRepository,
            TradePostRepository postRepository,
            UserRepository userRepository) {
        this.chatMessageRepository = chatMessageRepository;
        this.applicationRepository = applicationRepository;
        this.postRepository = postRepository;
        this.userRepository = userRepository;
    }

    // 채팅방 메시지 목록 조회 (오래된 순)
    @Transactional(readOnly = true)
    public List<ChatMessage> getMessages(Long applicationId, Long userId) {

        loadChatContext(applicationId, userId);

        return chatMessageRepository
                .findByApplicationIdOrderByCreatedAtAsc(applicationId);
    }

    // 메시지 전송
    @Transactional
    public ChatMessage sendMessage(
            Long applicationId,
            Long userId,
            String nickname,
            String content) {

        ChatContext context = loadChatContext(applicationId, userId);

        if (content == null || content.isBlank()) {
            throw new IllegalArgumentException("메시지를 입력해 주세요.");
        }

        String trimmedContent = content.trim();

        if (trimmedContent.length() > MAX_MESSAGE_LENGTH) {
            throw new IllegalArgumentException(
                    "메시지는 " + MAX_MESSAGE_LENGTH + "자 이하로 입력해 주세요.");
        }

        String senderNickname = nickname;

        if (senderNickname == null || senderNickname.isBlank()) {
            senderNickname = context.isOwner()
                    ? context.post().getAuthorNickname()
                    : context.application().getNickname();
        }

        ChatMessage chatMessage = new ChatMessage();
        chatMessage.setApplicationId(applicationId);
        chatMessage.setSenderId(userId);
        chatMessage.setSenderNickname(senderNickname);
        chatMessage.setContent(trimmedContent);
        chatMessage.setIsRead(false);

        return chatMessageRepository.save(chatMessage);
    }

    // 상대방이 보낸 미읽음 메시지를 읽음 처리
    @Transactional
    public int markMessagesRead(Long applicationId, Long userId) {

        loadChatContext(applicationId, userId);

        List<ChatMessage> messages = chatMessageRepository
                .findByApplicationIdOrderByCreatedAtAsc(applicationId);

        List<ChatMessage> unreadMessages = new ArrayList<>();

        for (ChatMessage message : messages) {
            if (message.getSenderId() != null
                    && !message.getSenderId().equals(userId)
                    && !Boolean.TRUE.equals(message.getIsRead())) {
                message.setIsRead(true);
                unreadMessages.add(message);
            }
        }

        if (!unreadMessages.isEmpty()) {
            chatMessageRepository.saveAll(unreadMessages);
        }

        return unreadMessages.size();
    }

    // 내 채팅방 목록 (게시글 작성자 또는 매칭된 신청자 기준)
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getMyChatRooms(Long userId) {

        if (userId == null) {
            throw new IllegalArgumentException("로그인이 필요합니다.");
        }

        Map<Long, TradeApplication> acceptedApplications =
                new LinkedHashMap<>();

        // 내가 신청자로 참여 중인 채팅방
        for (TradeApplication application : applicationRepository
                .findByUserIdOrderByCreatedAtDesc(userId)) {
            if ("accepted".equals(application.getStatus())) {
                acceptedApplications.putIfAbsent(
                        application.getId(),
                        application);
            }
        }

        // 내가 게시글 작성자로 참여 중인 채팅방
        for (TradePost post : postRepository
                .findByUserIdOrderByCreatedAtDesc(userId)) {
            for (TradeApplication application : applicationRepository
                    .findByPostIdOrderByCreatedAtDesc(post.getId())) {
                if ("accepted".equals(application.getStatus())) {
                    acceptedApplications.putIfAbsent(
                            application.getId(),
                            application);
                }
            }
        }

        List<Map<String, Object>> rooms = new ArrayList<>();

        for (TradeApplication application : acceptedApplications.values()) {
            TradePost post = postRepository
                    .findById(application.getPostId())
                    .orElse(null);

            if (post == null) {
                continue;
            }

            boolean isOwner = post.getUserId() != null
                    && post.getUserId().equals(userId);

            Long partnerId = isOwner
                    ? application.getUserId()
                    : post.getUserId();

            String partnerNickname = isOwner
                    ? application.getNickname()
                    : post.getAuthorNickname();

            String partnerProfileImage = null;

            if (partnerId != null) {
                User partner = userRepository
                        .findById(partnerId)
                        .orElse(null);

                if (partner != null) {
                    partnerNickname = partner.getNickname();
                    partnerProfileImage = partner.getProfileImage();
                }
            }

            ChatMessage lastMessage = chatMessageRepository
                    .findTopByApplicationIdOrderByCreatedAtDesc(
                            application.getId())
                    .orElse(null);

            long unreadCount = chatMessageRepository
                    .countByApplicationIdAndSenderIdNotAndIsReadFalse(
                            application.getId(),
                            userId);

            Map<String, Object> room = new LinkedHashMap<>();
            room.put("applicationId", application.getId());
            room.put("postId", application.getPostId());
            room.put("postTitle", post.getTitle());
            room.put("partnerId", partnerId);
            room.put("partnerNickname", partnerNickname != null
                    ? partnerNickname
                    : "교환 상대");
            room.put("partnerProfileImage", partnerProfileImage);
            room.put("lastMessage", lastMessage != null
                    ? lastMessage.getContent()
                    : null);
            room.put("lastMessageSenderId", lastMessage != null
                    ? lastMessage.getSenderId()
                    : null);
            room.put("lastMessageSenderNickname", lastMessage != null
                    ? lastMessage.getSenderNickname()
                    : null);
            room.put("lastMessageAt", lastMessage != null
                    ? lastMessage.getCreatedAt()
                    : null);
            room.put("applicationCreatedAt", application.getCreatedAt());
            room.put("unreadCount", unreadCount);

            rooms.add(room);
        }

        // 최근 활동이 있는 채팅방부터 노출
        rooms.sort((a, b) -> lastActivityOf(b).compareTo(lastActivityOf(a)));

        return rooms;
    }

    private LocalDateTime lastActivityOf(Map<String, Object> room) {
        Object lastMessageAt = room.get("lastMessageAt");

        if (lastMessageAt instanceof LocalDateTime) {
            return (LocalDateTime) lastMessageAt;
        }

        Object applicationCreatedAt = room.get("applicationCreatedAt");

        if (applicationCreatedAt instanceof LocalDateTime) {
            return (LocalDateTime) applicationCreatedAt;
        }

        return LocalDateTime.MIN;
    }

    // 채팅방 접근 권한 검증: 매칭(accepted)된 신청의 게시글 작성자 또는 신청자 본인만 허용
    private ChatContext loadChatContext(Long applicationId, Long userId) {

        if (userId == null) {
            throw new IllegalArgumentException("로그인이 필요합니다.");
        }

        if (applicationId == null) {
            throw new IllegalArgumentException(NOT_FOUND_APPLICATION_MESSAGE);
        }

        TradeApplication application = applicationRepository
                .findById(applicationId)
                .orElseThrow(() -> new IllegalArgumentException(
                        NOT_FOUND_APPLICATION_MESSAGE));

        TradePost post = postRepository
                .findById(application.getPostId())
                .orElseThrow(() -> new IllegalArgumentException(
                        NOT_FOUND_POST_MESSAGE));

        if (!"accepted".equals(application.getStatus())) {
            throw new IllegalArgumentException(NOT_MATCHED_MESSAGE);
        }

        boolean isOwner = post.getUserId() != null
                && post.getUserId().equals(userId);

        boolean isApplicant = application.getUserId() != null
                && application.getUserId().equals(userId);

        if (!isOwner && !isApplicant) {
            throw new IllegalArgumentException(FORBIDDEN_MESSAGE);
        }

        return new ChatContext(application, post, isOwner, isApplicant);
    }

    private record ChatContext(
            TradeApplication application,
            TradePost post,
            boolean isOwner,
            boolean isApplicant) {
    }
}
