
package goods_swap_backend.controller;

import goods_swap_backend.service.ShopService;
import goods_swap_backend.service.TradeReviewService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@CrossOrigin(origins = "http://localhost:5173")
@RestController
@RequestMapping("/api/shops")
public class ShopController {

    private final ShopService shopService;

    public ShopController(ShopService shopService) {
        this.shopService = shopService;
    }

    // 교환터(유저 공개 프로필) 조회 (비로그인 공개)
    @GetMapping("/{userId}")
    public ResponseEntity<?> getUserShop(@PathVariable Long userId) {

        try {
            return ResponseEntity.ok(shopService.getUserShop(userId));

        } catch (IllegalArgumentException e) {
            String message = e.getMessage() != null
                    ? e.getMessage()
                    : "교환터를 불러오지 못했습니다.";

            HttpStatus status = TradeReviewService.NOT_FOUND_USER_MESSAGE
                    .equals(e.getMessage())
                    ? HttpStatus.NOT_FOUND
                    : HttpStatus.BAD_REQUEST;

            return ResponseEntity.status(status)
                    .body(Map.of("message", message));
        }
    }
}
