package com.example.schemachime.security;

import java.time.Instant;
import java.util.Comparator;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Component;

@Component
public class RateLimiter {

    private static final int MAX_ATTEMPTS = 5;
    private static final long WINDOW_SECONDS = 300; // 5 minutes
    private static final int MAX_ENTRIES = 10_000;

    private final Map<String, RateWindow> attempts = new ConcurrentHashMap<>();

    /**
     * Checks the rate limit for a key and atomically counts one attempt.
     * Exactly one attempt is counted per call: if the window is already full,
     * returns false without incrementing. There is no separate recordFailure()
     * — callers must not double-count a failed attempt.
     *
     * @param key rate-limit key (e.g. "register:127.0.0.1")
     * @return true if the attempt is allowed (counted), false if rate-limited
     */
    public synchronized boolean isAllowed(String key) {
        Instant now = Instant.now();
        maybeEvict(now);

        RateWindow window = attempts.computeIfAbsent(key, k -> new RateWindow(now));
        if (now.isAfter(window.windowStart.plusSeconds(WINDOW_SECONDS))) {
            window.windowStart = now;
            window.count = 0;
        }

        if (window.count >= MAX_ATTEMPTS) {
            return false;
        }
        window.count++;
        return true;
    }

    private void maybeEvict(Instant now) {
        if (attempts.size() <= MAX_ENTRIES) {
            return;
        }
        attempts.entrySet().removeIf(entry ->
                now.isAfter(entry.getValue().windowStart.plusSeconds(WINDOW_SECONDS))
        );
        // If still over cap after evicting expired entries, remove the oldest windows
        if (attempts.size() > MAX_ENTRIES) {
            int toRemove = attempts.size() - MAX_ENTRIES;
            attempts.entrySet().stream()
                    .sorted(Comparator.comparingLong(e -> e.getValue().windowStart.toEpochMilli()))
                    .limit(toRemove)
                    .map(Map.Entry::getKey)
                    .forEach(attempts::remove);
        }
    }

    static class RateWindow {
        Instant windowStart;
        int count;

        RateWindow(Instant windowStart) {
            this.windowStart = windowStart;
            this.count = 0;
        }
    }
}