package com.duodeals.backend.service;

import com.duodeals.backend.entity.PushSubscription;
import com.duodeals.backend.entity.User;
import com.duodeals.backend.repository.PushSubscriptionRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import nl.martijndwars.webpush.Notification;
import nl.martijndwars.webpush.PushService;
import org.apache.http.HttpResponse;
import org.bouncycastle.jce.provider.BouncyCastleProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.Security;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@Service
@RequiredArgsConstructor
@Slf4j
public class PushNotificationService {

    private final PushSubscriptionRepository pushSubscriptionRepository;
    private final ObjectMapper objectMapper;
    private final ExecutorService pushExecutor = Executors.newCachedThreadPool();

    @Value("${app.vapid.public-key}")
    private String publicKey;

    @Value("${app.vapid.private-key}")
    private String privateKey;

    @Value("${app.vapid.subject:mailto:noreply@duodeals.com}")
    private String subject;

    private PushService pushService;

    @PostConstruct
    public void init() {
        try {
            if (Security.getProvider(BouncyCastleProvider.PROVIDER_NAME) == null) {
                Security.addProvider(new BouncyCastleProvider());
            }
            pushService = new PushService(publicKey, privateKey, subject);
        } catch (Exception e) {
            log.error("Failed to initialize Web Push service: {}", e.getMessage());
        }
    }

    public String getPublicKey() {
        return publicKey;
    }

    @Transactional
    public void subscribe(User user, String endpoint, String p256dh, String auth) {
        if (endpoint == null || endpoint.isBlank() || p256dh == null || auth == null) {
            return;
        }
        PushSubscription existing = pushSubscriptionRepository
                .findByUserIdAndEndpoint(user.getId(), endpoint)
                .orElse(null);
        if (existing != null) {
            existing.setP256dh(p256dh);
            existing.setAuth(auth);
            pushSubscriptionRepository.save(existing);
        } else {
            PushSubscription sub = PushSubscription.builder()
                    .user(user)
                    .endpoint(endpoint)
                    .p256dh(p256dh)
                    .auth(auth)
                    .build();
            pushSubscriptionRepository.save(sub);
        }
    }

    @Transactional
    public void unsubscribe(User user, String endpoint) {
        if (endpoint != null && !endpoint.isBlank()) {
            pushSubscriptionRepository.deleteByUserIdAndEndpoint(user.getId(), endpoint);
        }
    }

    /**
     * Dispatches a Web Push notification asynchronously to all registered devices for a user.
     */
    public void sendPushToUser(User recipient, String title, String body, String url) {
        if (pushService == null || recipient == null) return;

        List<PushSubscription> subscriptions = pushSubscriptionRepository.findByUserId(recipient.getId());
        if (subscriptions.isEmpty()) {
            log.info("No push subscriptions found for user {}", recipient.getUsername());
            return;
        }

        String payload;
        try {
            payload = objectMapper.writeValueAsString(Map.of(
                    "title", title,
                    "body", body,
                    "url", url != null ? url : "/"
            ));
        } catch (Exception e) {
            log.warn("Failed to serialize push payload: {}", e.getMessage());
            return;
        }

        log.info("Dispatching Web Push to {} ({} device(s)): {}", recipient.getUsername(), subscriptions.size(), title);
        for (PushSubscription sub : subscriptions) {
            pushExecutor.submit(() -> {
                try {
                    Notification notification = new Notification(
                            sub.getEndpoint(),
                            sub.getP256dh(),
                            sub.getAuth(),
                            payload
                    );
                    HttpResponse response = pushService.send(notification);
                    int status = response.getStatusLine().getStatusCode();
                    log.info("Web Push response for {}: HTTP {}", recipient.getUsername(), status);
                    if (status == 404 || status == 410) {
                        pushSubscriptionRepository.deleteById(sub.getId());
                    }
                } catch (Exception e) {
                    log.error("Web Push delivery failed for user {}: {}", recipient.getUsername(), e.getMessage(), e);
                }
            });
        }
    }
}
