package com.example.schemachime.service;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {

    private final JwtService service = new JwtService();

    private void initService() {
        ReflectionTestUtils.setField(service, "secret", "test-secret-key-at-least-32-chars-long");
        ReflectionTestUtils.setField(service, "expiration", 86400000L);
    }

    @Test
    void generateToken_returnsNonEmptyString() {
        initService();

        String token = service.generateToken("test@example.com");

        assertNotNull(token);
        assertFalse(token.isBlank());
    }

    @Test
    void extractEmail_returnsOriginalEmail() {
        initService();

        String token = service.generateToken("test@example.com");
        String email = service.extractEmail(token);

        assertEquals("test@example.com", email);
    }

    @Test
    void isTokenValid_returnsTrueForValidToken() {
        initService();

        String token = service.generateToken("test@example.com");

        assertTrue(service.isTokenValid(token, "test@example.com"));
    }

    @Test
    void isTokenValid_returnsFalseForWrongEmail() {
        initService();

        String token = service.generateToken("test@example.com");

        assertFalse(service.isTokenValid(token, "wrong@example.com"));
    }

    @Test
    void isTokenValid_returnsFalseForTamperedToken() {
        initService();

        String token = service.generateToken("test@example.com");
        String tampered = token.substring(0, token.length() - 5) + "XXXXX";

        assertThrows(Exception.class, () -> service.isTokenValid(tampered, "test@example.com"));
    }
}