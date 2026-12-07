package com.example.schemachime.dto;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

import com.example.schemachime.model.CheckHistory;
import com.example.schemachime.model.MonitoredEndpoint;

public record EndpointDetailResponse(
        Long endpointId,
        String endpointUrl,
        String httpMethod,
        String headersJson,
        String requestBody,
        Integer pollingIntervalSeconds,
        String alertEmail,
        String status,
        String baselineSchemaJson,
        String latestPayloadJson,
        LocalDateTime lastCheckedAt,
        LocalDateTime createdAt,
        List<HistoryEntry> recentHistory
) {

    public record HistoryEntry(
            Long id,
            Long endpointId,
            String endpointUrl,
            LocalDateTime checkedAt,
            Integer httpStatus,
            Long latencyMs,
            String schemaResult
    ) {
    }

    public static EndpointDetailResponse from(MonitoredEndpoint endpoint, List<CheckHistory> history) {
        String endpointUrl = endpoint.getUrl();
        List<HistoryEntry> entries = history.stream()
                .map(h -> new HistoryEntry(
                        h.getId(),
                        endpoint.getId(),
                        endpointUrl,
                        h.getCheckedAt(),
                        h.getHttpStatus(),
                        h.getLatencyMs(),
                        h.getSchemaResult()
                ))
                .collect(Collectors.toList());

        return new EndpointDetailResponse(
                endpoint.getId(),
                endpointUrl,
                endpoint.getHttpMethod(),
                endpoint.getHeadersJson(),
                endpoint.getRequestBody(),
                endpoint.getPollingIntervalSeconds(),
                endpoint.getAlertEmail(),
                endpoint.getStatus(),
                endpoint.getBaselineSchemaJson(),
                endpoint.getLatestPayloadJson(),
                endpoint.getLastCheckedAt(),
                endpoint.getCreatedAt(),
                entries
        );
    }
}