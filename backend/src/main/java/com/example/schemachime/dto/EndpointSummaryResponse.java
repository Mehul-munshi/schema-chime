package com.example.schemachime.dto;

import java.time.LocalDateTime;

import com.example.schemachime.model.MonitoredEndpoint;

public record EndpointSummaryResponse(
        Long endpointId,
        String endpointUrl,
        String httpMethod,
        Integer pollingIntervalSeconds,
        String alertEmail,
        String status,
        LocalDateTime lastCheckedAt,
        LocalDateTime createdAt
) {

    public static EndpointSummaryResponse from(MonitoredEndpoint endpoint) {
        return new EndpointSummaryResponse(
                endpoint.getId(),
                endpoint.getUrl(),
                endpoint.getHttpMethod(),
                endpoint.getPollingIntervalSeconds(),
                endpoint.getAlertEmail(),
                endpoint.getStatus(),
                endpoint.getLastCheckedAt(),
                endpoint.getCreatedAt()
        );
    }
}