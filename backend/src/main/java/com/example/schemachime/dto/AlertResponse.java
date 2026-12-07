package com.example.schemachime.dto;

import java.time.LocalDateTime;

import com.example.schemachime.model.DriftAlert;

public record AlertResponse(
        Long id,
        Long endpointId,
        String endpointUrl,
        LocalDateTime detectedAt,
        String breakingChangeSummary,
        String emailSentTo,
        boolean emailSent,
        String status
) {

    public static AlertResponse from(DriftAlert alert) {
        return new AlertResponse(
                alert.getId(),
                alert.getEndpoint().getId(),
                alert.getEndpoint().getUrl(),
                alert.getDetectedAt(),
                alert.getBreakingChangeSummary(),
                alert.getEmailSentTo(),
                alert.isEmailSent(),
                alert.getStatus()
        );
    }
}