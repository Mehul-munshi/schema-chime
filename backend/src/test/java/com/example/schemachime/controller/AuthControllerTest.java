package com.example.schemachime.controller;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.example.schemachime.dto.AuthResponse;
import com.example.schemachime.dto.AuthLoginRequest;
import com.example.schemachime.dto.AuthRegisterRequest;
import com.example.schemachime.model.User;
import com.example.schemachime.repository.UserRepository;
import com.example.schemachime.security.RateLimiter;
import com.example.schemachime.service.JwtService;
import com.example.schemachime.service.UserDetailsServiceImpl;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import jakarta.servlet.http.HttpServletRequest;

@ExtendWith(MockitoExtension.class)
class AuthControllerTest {

    @Mock
    private AuthenticationManager authenticationManager;

    @Mock
    private UserDetailsServiceImpl userDetailsService;

    @Mock
    private UserRepository userRepository;

    @Mock
    private JwtService jwtService;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private RateLimiter rateLimiter;

    @Mock
    private HttpServletRequest httpServletRequest;

    private AuthController controller;

    @BeforeEach
    void setUp() {
        controller = new AuthController(authenticationManager, userDetailsService, userRepository, jwtService, passwordEncoder, rateLimiter);
    }

    @Test
    void register_newUser_returnsTokenAndUser() {
        AuthRegisterRequest request = new AuthRegisterRequest("test@example.com", "password123", "Test User");
        User savedUser = new User(1L, "test@example.com", "hashedPassword", "Test User", null);

        when(httpServletRequest.getRemoteAddr()).thenReturn("127.0.0.1");
        when(rateLimiter.isAllowed("register:127.0.0.1")).thenReturn(true);
        when(userRepository.existsByEmail("test@example.com")).thenReturn(false);
        when(passwordEncoder.encode("password123")).thenReturn("hashedPassword");
        when(userRepository.save(any(User.class))).thenReturn(savedUser);
        when(jwtService.generateToken("test@example.com")).thenReturn("fake-token");

        ResponseEntity<?> response = controller.register(httpServletRequest, request);

        assertEquals(200, response.getStatusCode().value());
        AuthResponse body = (AuthResponse) response.getBody();
        assertNotNull(body);
        assertEquals("fake-token", body.token());
        assertEquals(1L, body.id());
        assertEquals("test@example.com", body.email());
        assertEquals("Test User", body.fullName());
    }

    @Test
    void register_duplicateEmail_returnsGenericMessage() {
        AuthRegisterRequest request = new AuthRegisterRequest("test@example.com", "password123", "Test User");

        when(httpServletRequest.getRemoteAddr()).thenReturn("127.0.0.1");
        when(rateLimiter.isAllowed("register:127.0.0.1")).thenReturn(true);
        when(userRepository.existsByEmail("test@example.com")).thenReturn(true);

        ResponseEntity<?> response = controller.register(httpServletRequest, request);

        assertEquals(200, response.getStatusCode().value());
        assertTrue(response.getBody().toString().contains("Registration complete"));
    }

    @Test
    void register_rateLimited_returnsTooManyRequests() {
        AuthRegisterRequest request = new AuthRegisterRequest("test@example.com", "password123", "Test User");

        when(httpServletRequest.getRemoteAddr()).thenReturn("127.0.0.1");
        when(rateLimiter.isAllowed("register:127.0.0.1")).thenReturn(false);

        ResponseEntity<?> response = controller.register(httpServletRequest, request);

        assertEquals(429, response.getStatusCode().value());
    }

    @Test
    void login_validCredentials_returnsTokenAndUser() {
        AuthLoginRequest request = new AuthLoginRequest("test@example.com", "password123");
        UserDetails userDetails = org.springframework.security.core.userdetails.User.builder()
                .username("test@example.com")
                .password("password123")
                .roles("USER")
                .build();
        User user = new User(1L, "test@example.com", "hashedPassword", "Test User", null);

        when(httpServletRequest.getRemoteAddr()).thenReturn("127.0.0.1");
        when(rateLimiter.isAllowed("login:127.0.0.1")).thenReturn(true);
        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class))).thenReturn(null);
        when(userDetailsService.loadUserByUsername("test@example.com")).thenReturn(userDetails);
        when(jwtService.generateToken("test@example.com")).thenReturn("fake-token");
        when(userRepository.findByEmail("test@example.com")).thenReturn(user);

        ResponseEntity<?> response = controller.login(httpServletRequest, request);

        assertEquals(200, response.getStatusCode().value());
        AuthResponse body = (AuthResponse) response.getBody();
        assertNotNull(body);
        assertEquals("fake-token", body.token());
        assertEquals(1L, body.id());
        assertEquals("test@example.com", body.email());
        assertEquals("Test User", body.fullName());
    }

    @Test
    void login_wrongPassword_throwsBadCredentialsException() {
        AuthLoginRequest request = new AuthLoginRequest("test@example.com", "wrongPassword");

        when(httpServletRequest.getRemoteAddr()).thenReturn("127.0.0.1");
        when(rateLimiter.isAllowed("login:127.0.0.1")).thenReturn(true);
        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class)))
                .thenThrow(new BadCredentialsException("Bad credentials"));

        ResponseEntity<?> response = controller.login(httpServletRequest, request);

        assertEquals(401, response.getStatusCode().value());
    }

    @Test
    void login_rateLimited_returnsTooManyRequests() {
        AuthLoginRequest request = new AuthLoginRequest("test@example.com", "password123");

        when(httpServletRequest.getRemoteAddr()).thenReturn("127.0.0.1");
        when(rateLimiter.isAllowed("login:127.0.0.1")).thenReturn(false);

        ResponseEntity<?> response = controller.login(httpServletRequest, request);

        assertEquals(429, response.getStatusCode().value());
    }
}