package com.example.schemachime.dto;

public record AuthRegisterRequest(
        String email,
        String password,
        String fullName
) {
}