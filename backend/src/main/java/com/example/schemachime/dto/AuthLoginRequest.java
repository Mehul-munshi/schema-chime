package com.example.schemachime.dto;

public record AuthLoginRequest(
        String email,
        String password
) {
}