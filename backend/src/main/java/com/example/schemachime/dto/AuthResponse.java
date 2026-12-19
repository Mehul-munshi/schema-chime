package com.example.schemachime.dto;

public record AuthResponse(
        String token,
        Long id,
        String email,
        String fullName
) {
}