package com.example.schemachime.security;

import java.time.Instant;
import java.util.Comparator;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Component;

@Component
public class GuestRateLimiter {

    private static final int MAX_CHECKS = 3;
    private static final long WINDOW_SECONDS = 86400; // 24 hours
    private static final int MAX_ENTRIES = 10_000;

    private final Map<String, GuestRateWindow> windows = new ConcurrentHashMap<>();

    /**
     * Atomically checks if the IP has remaining checks and consumes one if so.
     *
     * @return remaining checks after consumption (0, 1, or 2), or -1 if the limit is reached.
     */
    public synchronized int tryConsume(String ip) {
        Instant now = Instant.now();
        maybeEvict(now);

        GuestRateWindow window = windows.computeIfAbsent(ip, k -> new GuestRateWindow(now));

        if (now.isAfter(window.windowStart.plusSeconds(WINDOW_SECONDS))) {
            window.windowStart = now;
            window.count = 0;
        }

        if (window.count >= MAX_CHECKS) {
            return -1;
        }

        window.count++;
        return MAX_CHECKS - window.count;
    }

    public int checksRemaining(String ip) {
        Instant now = Instant.now();
        maybeEvict(now);
        GuestRateWindow window = windows.get(ip);
        if (window == null) {
            return MAX_CHECKS;
        }
        synchronized (window) {
            if (now.isAfter(window.windowStart.plusSeconds(WINDOW_SECONDS))) {
                return MAX_CHECKS;
            }
            return Math.max(0, MAX_CHECKS - window.count);
        }
    }

    private void maybeEvict(Instant now) {
        if (windows.size() <= MAX_ENTRIES) {
            return;
        }
        windows.entrySet().removeIf(entry ->
                now.isAfter(entry.getValue().windowStart.plusSeconds(WINDOW_SECONDS))
        );
        // If still over cap after evicting expired entries, remove the oldest windows
        if (windows.size() > MAX_ENTRIES) {
            int toRemove = windows.size() - MAX_ENTRIES;
            windows.entrySet().stream()
                    .sorted(Comparator.comparingLong(e -> e.getValue().windowStart.toEpochMilli()))
                    .limit(toRemove)
                    .map(Map.Entry::getKey)
                    .forEach(windows::remove);
        }
    }

    private static class GuestRateWindow {
        Instant windowStart;
        int count;

        GuestRateWindow(Instant windowStart) {
            this.windowStart = windowStart;
            this.count = 0;
        }
    }
}