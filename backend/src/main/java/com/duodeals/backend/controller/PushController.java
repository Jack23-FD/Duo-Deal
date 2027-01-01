package com.duodeals.backend.controller;

import com.duodeals.backend.entity.User;
import com.duodeals.backend.service.AuthService;
import com.duodeals.backend.service.PushNotificationService;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/push")
@RequiredArgsConstructor
public class PushController {

    private final PushNotificationService pushNotificationService;
    private final AuthService authService;

    @Data
    public static class SubscribeRequest {
        private String endpoint;
        private Keys keys;

        @Data
        public static class Keys {
            private String p256dh;
            private String auth;
        }
    }

    @GetMapping("/public-key")
    public ResponseEntity<Map<String, String>> getPublicKey() {
        return ResponseEntity.ok(Map.of("publicKey", pushNotificationService.getPublicKey()));
    }

    @PostMapping("/subscribe")
    public ResponseEntity<Void> subscribe(@RequestBody SubscribeRequest request) {
        User user = authService.getAuthenticatedUser();
        if (request.getKeys() != null) {
            pushNotificationService.subscribe(
                    user,
                    request.getEndpoint(),
                    request.getKeys().getP256dh(),
                    request.getKeys().getAuth()
            );
        }
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/unsubscribe")
    public ResponseEntity<Void> unsubscribe(@RequestBody Map<String, String> body) {
        User user = authService.getAuthenticatedUser();
        pushNotificationService.unsubscribe(user, body.get("endpoint"));
        return ResponseEntity.ok().build();
    }

    @PostMapping("/test")
    public ResponseEntity<Void> sendTestPush() {
        User user = authService.getAuthenticatedUser();
        pushNotificationService.sendPushToUser(
                user,
                "Duo Deals",
                "Push notifications are active on this browser!",
                "/"
        );
        return ResponseEntity.ok().build();
    }
}
