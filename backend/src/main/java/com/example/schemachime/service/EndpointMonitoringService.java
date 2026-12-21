package com.example.schemachime.service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Iterator;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;
import java.net.InetAddress;
import java.net.URI;
import java.net.UnknownHostException;
import java.net.http.HttpClient;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.TransactionStatus;
import org.springframework.transaction.support.DefaultTransactionDefinition;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import com.example.schemachime.model.CheckHistory;
import com.example.schemachime.model.DriftAlert;
import com.example.schemachime.model.MonitoredEndpoint;
import com.example.schemachime.model.User;
import com.example.schemachime.repository.CheckHistoryRepository;
import com.example.schemachime.repository.DriftAlertRepository;
import com.example.schemachime.repository.MonitoredEndpointRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

@Service
public class EndpointMonitoringService {

    private static final Logger log = LoggerFactory.getLogger(EndpointMonitoringService.class);

    private final MonitoredEndpointRepository endpointRepository;
    private final CheckHistoryRepository checkHistoryRepository;
    private final DriftAlertRepository driftAlertRepository;
    private final SchemaExtractorService schemaExtractorService;
    private final SchemaDiffService schemaDiffService;
    private final EmailAlertService emailAlertService;
    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final PlatformTransactionManager transactionManager;
    private final AtomicBoolean pollLock = new AtomicBoolean(false);

    public EndpointMonitoringService(
            MonitoredEndpointRepository endpointRepository,
            CheckHistoryRepository checkHistoryRepository,
            DriftAlertRepository driftAlertRepository,
            SchemaExtractorService schemaExtractorService,
            SchemaDiffService schemaDiffService,
            EmailAlertService emailAlertService,
            ObjectMapper objectMapper,
            PlatformTransactionManager transactionManager) {
        this.endpointRepository = endpointRepository;
        this.checkHistoryRepository = checkHistoryRepository;
        this.driftAlertRepository = driftAlertRepository;
        this.schemaExtractorService = schemaExtractorService;
        this.schemaDiffService = schemaDiffService;
        this.emailAlertService = emailAlertService;
        this.objectMapper = objectMapper;
        this.transactionManager = transactionManager;
        HttpClient httpClient = HttpClient.newBuilder()
                .followRedirects(HttpClient.Redirect.NEVER)
                .connectTimeout(Duration.ofSeconds(5))
                .build();
        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(httpClient);
        requestFactory.setReadTimeout(Duration.ofSeconds(10));
        this.restClient = RestClient.builder()
                .requestFactory(requestFactory)
                .build();
    }

    public void checkEndpointNow(Long endpointId) {
        MonitoredEndpoint endpoint = endpointRepository.findByIdFetchUser(endpointId)
                .orElseThrow(() -> new RuntimeException("Endpoint not found: " + endpointId));

        long startMs = System.currentTimeMillis();
        int httpStatus = 0;
        String responseBody = null;
        boolean httpSuccess = false;

        try {
            validateTargetUrl(endpoint.getUrl());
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
                        log.warn("Failed to parse headersJson for endpoint {}: {}", endpointId, e.getMessage());
                    }
                });
            }

            if (endpoint.getRequestBody() != null && !endpoint.getRequestBody().isBlank()) {
                spec = spec.body(endpoint.getRequestBody());
            }

            ResponseEntity<String> response = spec.retrieve().toEntity(String.class);
            httpStatus = response.getStatusCode().value();
            responseBody = response.getBody() != null ? response.getBody() : "";
            httpSuccess = response.getStatusCode().is2xxSuccessful();
        } catch (RestClientResponseException e) {
            log.warn("HTTP error for endpoint {} ({}): status {}", endpointId, endpoint.getUrl(), e.getStatusCode());
            httpStatus = e.getStatusCode().value();
        } catch (Exception e) {
            log.warn("Unexpected error for endpoint {} ({}): {}", endpointId, endpoint.getUrl(), e.getMessage());
            httpStatus = 0;
        }

        long latencyMs = System.currentTimeMillis() - startMs;

        String extractedSchema = null;
        if (httpSuccess && responseBody != null) {
            try {
                extractedSchema = schemaExtractorService.extractSchemaJson(responseBody);
            } catch (Exception e) {
                log.warn("Failed to extract schema for endpoint {}: {}", endpointId, e.getMessage());
            }
        }

        LocalDateTime now = LocalDateTime.now();
        endpoint.setLastCheckedAt(now);

        String schemaResult;
        List<String> drift = List.of();

        if (!httpSuccess || extractedSchema == null) {
            schemaResult = "ERROR";
        } else {
            endpoint.setLatestPayloadJson(responseBody);
            String baselineSchemaJson = endpoint.getBaselineSchemaJson();
            if (baselineSchemaJson == null || baselineSchemaJson.isBlank()) {
                endpoint.setBaselineSchemaJson(extractedSchema);
                endpoint.setStatus("HEALTHY");
                schemaResult = "HEALTHY";
            } else {
                drift = schemaDiffService.detectDrift(baselineSchemaJson, extractedSchema);
                if (!drift.isEmpty()) {
                    endpoint.setStatus("DRIFT_DETECTED");
                    schemaResult = "DRIFT_DETECTED";
                } else {
                    endpoint.setStatus("HEALTHY");
                    schemaResult = "HEALTHY";
                }
            }
        }

        // Step 2: Short transactional write boundary — no outbound HTTP inside here
        DriftAlert createdAlert = null;
        boolean alertCreated = false;
        DefaultTransactionDefinition def = new DefaultTransactionDefinition();
        def.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRED);
        TransactionStatus status = transactionManager.getTransaction(def);
        try {
            boolean hasUnresolved = driftAlertRepository.existsByEndpointIdAndStatus(endpoint.getId(), "UNRESOLVED");
            if (!drift.isEmpty() && !hasUnresolved) {
                DriftAlert alert = new DriftAlert();
                alert.setEndpoint(endpoint);
                alert.setUser(endpoint.getUser());
                alert.setDetectedAt(now);
                alert.setBreakingChangeSummary(String.join("; ", drift));
                alert.setEmailSentTo(endpoint.getAlertEmail());
                alert.setEmailSent(false);
                alert.setStatus("UNRESOLVED");
                driftAlertRepository.save(alert);
                createdAlert = alert;
            }

            CheckHistory history = new CheckHistory();
            history.setEndpoint(endpoint);
            history.setCheckedAt(now);
            history.setHttpStatus(httpStatus);
            history.setLatencyMs(latencyMs);
            history.setSchemaResult(schemaResult);
            checkHistoryRepository.save(history);

            endpointRepository.save(endpoint);

            if (createdAlert != null) {
                alertCreated = true;
            }
            transactionManager.commit(status);
        } catch (OptimisticLockingFailureException e) {
            if (!status.isCompleted()) {
                transactionManager.rollback(status);
            }
            log.warn("Optimistic lock failure for endpoint {}: {}", endpointId, e.getMessage());
        } catch (Exception e) {
            if (!status.isCompleted()) {
                transactionManager.rollback(status);
            }
            throw e;
        }

        // Step 3: Post-commit email — only if transaction committed and a new alert was created
        if (alertCreated && createdAlert != null) {
            try {
                User user = endpoint.getUser();
                String toEmail = user != null ? user.getEmail() : endpoint.getAlertEmail();
                emailAlertService.sendDriftAlert(
                        toEmail,
                        endpoint,
                        createdAlert
                );
            } catch (Exception e) {
                log.warn("Failed to send drift alert email for endpoint {}: {}", endpointId, e.getMessage());
            }
        }
    }

    public void pollDueEndpoints() {
        runPollIfUnlocked(() -> {
            List<MonitoredEndpointRepository.EndpointPollTarget> endpoints = endpointRepository.findAllPollTargetsAllUsers();
            pollEndpoints(endpoints);
        });
    }

    @Scheduled(fixedDelay = 15000)
    public void pollAllDueEndpointsForScheduler() {
        runPollIfUnlocked(() -> {
            List<MonitoredEndpointRepository.EndpointPollTarget> endpoints = endpointRepository.findAllPollTargetsAllUsers();
            pollEndpoints(endpoints);
        });
    }

    private void runPollIfUnlocked(Runnable pollAction) {
        if (!pollLock.compareAndSet(false, true)) {
            log.debug("Poll already running — skipping overlapping poll.");
            return;
        }
        try {
            pollAction.run();
        } finally {
            pollLock.set(false);
        }
    }

    private void pollEndpoints(List<MonitoredEndpointRepository.EndpointPollTarget> endpoints) {
        LocalDateTime now = LocalDateTime.now();

        for (MonitoredEndpointRepository.EndpointPollTarget endpoint : endpoints) {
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
                try {
                    checkEndpointNow(endpoint.getId());
                } catch (Exception e) {
                    log.warn("Scheduled check failed for endpoint {}: {}", endpoint.getId(), e.getMessage());
                }
            }
        }
    }

    public void validateTargetUrl(String url) {
        if (url == null || url.isBlank()) {
            throw new IllegalArgumentException("Target URL is not allowed");
        }
        URI uri;
        try {
            uri = new URI(url);
        } catch (Exception e) {
            throw new IllegalArgumentException("Target URL is not allowed");
        }
        String scheme = uri.getScheme();
        if (!"http".equalsIgnoreCase(scheme) && !"https".equalsIgnoreCase(scheme)) {
            throw new IllegalArgumentException("Target URL is not allowed");
        }
        String host = uri.getHost();
        if (host == null || host.isBlank()) {
            throw new IllegalArgumentException("Target URL is not allowed");
        }
        try {
            InetAddress[] addresses = InetAddress.getAllByName(host);
            for (InetAddress addr : addresses) {
                if (addr.isLoopbackAddress() || addr.isAnyLocalAddress() || addr.isLinkLocalAddress() || addr.isSiteLocalAddress()) {
                    throw new IllegalArgumentException("Target URL is not allowed");
                }
                if (addr instanceof java.net.Inet4Address) {
                    byte[] bytes = addr.getAddress();
                    if (bytes[0] == 10) throw new IllegalArgumentException("Target URL is not allowed");
                    if (bytes[0] == 172 && bytes[1] >= 16 && bytes[1] <= 31) throw new IllegalArgumentException("Target URL is not allowed");
                    if (bytes[0] == 192 && bytes[1] == 168) throw new IllegalArgumentException("Target URL is not allowed");
                    if (bytes[0] == 169 && bytes[1] == 254) throw new IllegalArgumentException("Target URL is not allowed");
                    if (bytes[0] == 0) throw new IllegalArgumentException("Target URL is not allowed");
                } else if (addr instanceof java.net.Inet6Address) {
                    byte[] bytes = addr.getAddress();
                    if (bytes.length == 16 && (bytes[0] & 0xFE) == 0xFC) {
                        throw new IllegalArgumentException("Target URL is not allowed");
                    }
                }
            }
        } catch (UnknownHostException e) {
            throw new IllegalArgumentException("Target URL is not allowed");
        }
    }
}

