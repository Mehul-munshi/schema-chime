package com.example.schemachime.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.schemachime.dto.AuthResponse;
import com.example.schemachime.dto.AuthLoginRequest;
import com.example.schemachime.dto.AuthRegisterRequest;
import com.example.schemachime.model.User;
import com.example.schemachime.repository.UserRepository;
import com.example.schemachime.security.RateLimiter;
import com.example.schemachime.service.JwtService;
import com.example.schemachime.service.UserDetailsServiceImpl;

import jakarta.validation.Valid;
import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final UserDetailsServiceImpl userDetailsService;
    private final UserRepository userRepository;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;
    private final RateLimiter rateLimiter;

    public AuthController(AuthenticationManager authenticationManager,
                          UserDetailsServiceImpl userDetailsService,
                          UserRepository userRepository,
                          JwtService jwtService,
                          PasswordEncoder passwordEncoder,
                          RateLimiter rateLimiter) {
        this.authenticationManager = authenticationManager;
        this.userDetailsService = userDetailsService;
        this.userRepository = userRepository;
        this.jwtService = jwtService;
        this.passwordEncoder = passwordEncoder;
        this.rateLimiter = rateLimiter;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(HttpServletRequest request, @Valid @RequestBody AuthRegisterRequest requestBody) {
        String clientIp = request.getRemoteAddr();
        if (!rateLimiter.isAllowed("register:" + clientIp)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).body("Too many registration attempts. Please try again later.");
        }

        if (userRepository.existsByEmail(requestBody.email())) {
            return ResponseEntity.ok().body("Registration complete. Please check your email to verify your account.");
        }

        User user = new User();
        user.setEmail(requestBody.email());
        user.setPasswordHash(passwordEncoder.encode(requestBody.password()));
        user.setFullName(requestBody.fullName());
        user = userRepository.save(user);

        String token = jwtService.generateToken(user.getEmail());
        return ResponseEntity.ok(new AuthResponse(token, user.getId(), user.getEmail(), user.getFullName()));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(HttpServletRequest request, @Valid @RequestBody AuthLoginRequest requestBody) {
        String clientIp = request.getRemoteAddr();
        if (!rateLimiter.isAllowed("login:" + clientIp)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).body("Too many login attempts. Please try again later.");
        }

        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(requestBody.email(), requestBody.password()));
        } catch (Exception e) {
            rateLimiter.recordFailure("login:" + clientIp);
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Invalid credentials");
        }

        UserDetails userDetails = userDetailsService.loadUserByUsername(requestBody.email());
        String token = jwtService.generateToken(userDetails.getUsername());

        User user = userRepository.findByEmail(requestBody.email());
        return ResponseEntity.ok(new AuthResponse(token, user.getId(), user.getEmail(), user.getFullName()));
    }

    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser() {
        Object principal = SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        if (principal instanceof UserDetails) {
            User user = userRepository.findByEmail(((UserDetails) principal).getUsername());
            if (user != null) {
                return ResponseEntity.ok(new AuthResponse(null, user.getId(), user.getEmail(), user.getFullName()));
            }
        }
        return ResponseEntity.badRequest().body("User not authenticated");
    }
}