package com.example.schemachime.service;

import java.time.LocalDateTime;
import java.util.Iterator;
import java.util.List;

import org.springframework.http.HttpMethod;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import com.example.schemachime.model.CheckHistory;
import com.example.schemachime.model.DriftAlert;
import com.example.schemachime.model.MonitoredEndpoint;
import com.example.schemachime.repository.CheckHistoryRepository;
import com.example.schemachime.repository.DriftAlertRepository;
import com.example.schemachime.repository.MonitoredEndpointRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

@Service
public class EndpointMonitoringService {

    private final MonitoredEndpointRepository endpointRepository;
    private final CheckHistoryRepository checkHistoryRepository;
    private final DriftAlertRepository driftAlertRepository;
    private final SchemaExtractorService schemaExtractorService;
    private final SchemaDiffService schemaDiffService;
    private final EmailAlertService emailAlertService;
    private final RestClient restClient;
    private final ObjectMapper objectMapper;

    public EndpointMonitoringService(
            MonitoredEndpointRepository endpointRepository,
            CheckHistoryRepository checkHistoryRepository,
            DriftAlertRepository driftAlertRepository,
            SchemaExtractorService schemaExtractorService,
            SchemaDiffService schemaDiffService,
            EmailAlertService emailAlertService,
            ObjectMapper objectMapper) {
        this.endpointRepository = endpointRepository;
        this.checkHistoryRepository = checkHistoryRepository;
        this.driftAlertRepository = driftAlertRepository;
        this.schemaExtractorService = schemaExtractorService;
        this.schemaDiffService = schemaDiffService;
        this.emailAlertService = emailAlertService;
        this.objectMapper = objectMapper;
        this.restClient = RestClient.create();
    }
    public void checkEndpointNow(Long endpointId) {
        MonitoredEndpoint endpoint = endpointRepository.findById(endpointId)
                .orElseThrow(() -> new RuntimeException("Endpoint not found: " + endpointId));

        long startMs = System.currentTimeMillis();
        Integer httpStatus;
        Long latencyMs;
        String responseBody;

        try {
            var spec = restClient.method(HttpMethod.valueOf(endpoint.getHttpMethod()))
                    .uri(endpoint.getUrl());

            if (endpoint.getHeadersJson() != null && !endpoint.getHeadersJson().isBlank()) {
                spec = spec.headers(headers -> {
                    try {
                        JsonNode headersNode = objectMapper.readTree(endpoint.getHeadersJson());
                        Iterator<String> headerNames = headersNode.fieldNames();
                        while (headerNames.hasNext()) {
                            String key = headerNames.next();
                            headers.add(key, headersNode.get(key).asText());
                        }
                    } catch (Exception e) {
                        System.err.println("WARNING: Failed to parse headersJson for endpoint " + endpointId + ": " + e.getMessage());
                    }
                });
            }

            if (endpoint.getRequestBody() != null && !endpoint.getRequestBody().isBlank()) {
                spec = spec.body(endpoint.getRequestBody());
            }

            responseBody = spec.retrieve().body(String.class);
            if (responseBody == null) {
                responseBody = "";
            }
            httpStatus = 200;
        } catch (Exception e) {
            responseBody = e.getMessage();
            httpStatus = 0;
        }

        latencyMs = System.currentTimeMillis() - startMs;

        String extractedSchema = null;
        try {
            extractedSchema = schemaExtractorService.extractSchemaJson(responseBody);
        } catch (Exception e) {
            System.err.println("WARNING: Failed to extract schema for endpoint " + endpointId + ": " + e.getMessage());
        }

        CheckHistory history = new CheckHistory();
        history.setEndpoint(endpoint);
        history.setCheckedAt(LocalDateTime.now());
        history.setHttpStatus(httpStatus);
        history.setLatencyMs(latencyMs);
        history.setSchemaResult("HEALTHY");
        checkHistoryRepository.save(history);

        endpoint.setLatestPayloadJson(responseBody);
        endpoint.setLastCheckedAt(LocalDateTime.now());

        String baselineSchemaJson = endpoint.getBaselineSchemaJson();
        if (baselineSchemaJson == null || baselineSchemaJson.isBlank()) {
            if (extractedSchema != null) {
                endpoint.setBaselineSchemaJson(extractedSchema);
                endpoint.setStatus("HEALTHY");
            }
        } else {
            if (extractedSchema != null) {
                List<String> drift = schemaDiffService.detectDrift(baselineSchemaJson, extractedSchema);
                if (!drift.isEmpty()) {
                    endpoint.setStatus("DRIFT_DETECTED");

                    DriftAlert alert = new DriftAlert();
                    alert.setEndpoint(endpoint);
                    alert.setDetectedAt(LocalDateTime.now());
                    alert.setBreakingChangeSummary(String.join("; ", drift));
                    alert.setEmailSentTo(endpoint.getAlertEmail());
                    alert.setEmailSent(false);
                    alert.setStatus("UNRESOLVED");
                    driftAlertRepository.save(alert);

                    emailAlertService.sendDriftAlert(endpoint, drift);
                } else {
                    endpoint.setStatus("HEALTHY");
                }
            }
        }

        endpointRepository.save(endpoint);
    }

    @Scheduled(fixedDelay = 15000)
    public void pollDueEndpoints() {
        List<MonitoredEndpoint> endpoints = endpointRepository.findAll();
        LocalDateTime now = LocalDateTime.now();

        for (MonitoredEndpoint endpoint : endpoints) {
            boolean due = false;
            if (endpoint.getLastCheckedAt() == null) {
                due = true;
            } else if (endpoint.getPollingIntervalSeconds() != null) {
                long seconds = java.time.Duration.between(endpoint.getLastCheckedAt(), now).getSeconds();
                if (seconds >= endpoint.getPollingIntervalSeconds()) {
                    due = true;
                }
            }

            if (due) {
                checkEndpointNow(endpoint.getId());
            }
        }
    }
}

