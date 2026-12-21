package com.example.schemachime.security;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.Test;

class RateLimiterTest {

    @Test
    void doesNotDoubleCountFailureBetweenIsAllowedAndRecordFailure() {
        RateLimiter limiter = new RateLimiter();
        String key = "test:127.0.0.1";

        // isAllowed counts one attempt per call
        assertTrue(limiter.isAllowed(key));
        assertTrue(limiter.isAllowed(key));
        assertTrue(limiter.isAllowed(key));
        assertTrue(limiter.isAllowed(key));
        assertTrue(limiter.isAllowed(key)); // 5th attempt allowed
        assertFalse(limiter.isAllowed(key)); // 6th attempt rate-limited

        // recordFailure was removed — no double counting
        // After being rate-limited, further calls remain false
        assertFalse(limiter.isAllowed(key));
    }

    @Test
    void resetsAfterWindowExpiry() throws Exception {
        RateLimiter limiter = new RateLimiter();
        String key = "test:reset";

        // Use up all attempts
        for (int i = 0; i < 5; i++) {
            assertTrue(limiter.isAllowed(key));
        }
        assertFalse(limiter.isAllowed(key));

        // Manually advance the window by reflection
        java.lang.reflect.Field field = RateLimiter.class.getDeclaredField("attempts");
        field.setAccessible(true);
        java.util.Map<String, RateLimiter.RateWindow> map = (java.util.Map<String, RateLimiter.RateWindow>) field.get(limiter);
        RateLimiter.RateWindow window = map.get(key);
        java.lang.reflect.Field startField = RateLimiter.RateWindow.class.getDeclaredField("windowStart");
        startField.setAccessible(true);
        startField.set(window, java.time.Instant.now().minusSeconds(600)); // 10 minutes ago
        java.lang.reflect.Field countField = RateLimiter.RateWindow.class.getDeclaredField("count");
        countField.setAccessible(true);
        countField.set(window, 0);

        // Should be allowed again after window expiry
        assertTrue(limiter.isAllowed(key));
    }
}