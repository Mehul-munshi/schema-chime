package com.example.schemachime.security;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Component;

@Component
public class RateLimiter {

    private static final int MAX_ATTEMPTS = 5;
    private static final long WINDOW_SECONDS = 300; // 5 minutes

    private final Map<String, RateWindow> attempts = new ConcurrentHashMap<>();

    public boolean isAllowed(String key) {
        Instant now = Instant.now();
        RateWindow window = attempts.computeIfAbsent(key, k -> new RateWindow(now));

        // Reset window if expired
        if (now.isAfter(window.windowStart.plusSeconds(WINDOW_SECONDS))) {
            window = new RateWindow(now);
            attempts.put(key, window);
        }

        if (window.count >= MAX_ATTEMPTS) {
            return false;
        }

        window.count++;
        return true;
    }

    public void recordFailure(String key) {
        attempts.computeIfAbsent(key, k -> new RateWindow(Instant.now())).count++;
    }

    private static class RateWindow {
        Instant windowStart;
        int count;

        RateWindow(Instant windowStart) {
            this.windowStart = windowStart;
            this.count = 0;
        }
    }
}