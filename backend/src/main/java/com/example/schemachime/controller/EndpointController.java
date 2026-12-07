package com.example.schemachime.controller;

import java.net.URI;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.validation.annotation.Validated;
import jakarta.validation.Valid;

import com.example.schemachime.dto.CreateEndpointRequest;
import com.example.schemachime.dto.EndpointDetailResponse;
import com.example.schemachime.dto.EndpointSummaryResponse;
import com.example.schemachime.model.CheckHistory;
import com.example.schemachime.model.DriftAlert;
import com.example.schemachime.model.MonitoredEndpoint;
import com.example.schemachime.repository.CheckHistoryRepository;
import com.example.schemachime.repository.DriftAlertRepository;
import com.example.schemachime.repository.MonitoredEndpointRepository;
import com.example.schemachime.service.EndpointMonitoringService;
import com.example.schemachime.service.SchemaExtractorService;

@Validated
@RestController
@RequestMapping("/api/endpoints")
public class EndpointController {

    private final MonitoredEndpointRepository endpointRepository;
    private final CheckHistoryRepository checkHistoryRepository;
    private final DriftAlertRepository driftAlertRepository;
    private final EndpointMonitoringService endpointMonitoringService;
    private final SchemaExtractorService schemaExtractorService;

    public EndpointController(MonitoredEndpointRepository endpointRepository,
                              CheckHistoryRepository checkHistoryRepository,
                              DriftAlertRepository driftAlertRepository,
                              EndpointMonitoringService endpointMonitoringService,
                              SchemaExtractorService schemaExtractorService) {
        this.endpointRepository = endpointRepository;
        this.checkHistoryRepository = checkHistoryRepository;
        this.driftAlertRepository = driftAlertRepository;
        this.endpointMonitoringService = endpointMonitoringService;
        this.schemaExtractorService = schemaExtractorService;
    }

    @GetMapping
    public ResponseEntity<List<EndpointSummaryResponse>> getAllEndpoints() {
        List<MonitoredEndpoint> endpoints = endpointRepository.findAllByOrderByCreatedAtDesc();
        List<EndpointSummaryResponse> summaries = endpoints.stream()
                .map(EndpointSummaryResponse::from)
                .collect(Collectors.toList());
        return ResponseEntity.ok(summaries);
    }

    @PostMapping
    public ResponseEntity<EndpointDetailResponse> createEndpoint(@Valid @RequestBody CreateEndpointRequest request) {
        MonitoredEndpoint endpoint = new MonitoredEndpoint();
        endpoint.setUrl(request.url());
        endpoint.setHttpMethod(request.httpMethod() != null ? request.httpMethod() : "GET");
        endpoint.setHeadersJson(request.headersJson());
        endpoint.setRequestBody(request.requestBody());
        endpoint.setPollingIntervalSeconds(request.pollingIntervalSeconds());
        endpoint.setAlertEmail(request.alertEmail());
        endpoint.setStatus("HEALTHY");

        MonitoredEndpoint saved = endpointRepository.save(endpoint);
        endpointMonitoringService.checkEndpointNow(saved.getId());
        MonitoredEndpoint updated = endpointRepository.findById(saved.getId()).orElse(saved);
        List<CheckHistory> history = checkHistoryRepository.findTop20ByEndpointIdOrderByCheckedAtDesc(updated.getId());

        return ResponseEntity.created(URI.create("/api/endpoints/" + updated.getId()))
                .body(EndpointDetailResponse.from(updated, history));
    }

    @GetMapping("/{id}")
    public ResponseEntity<EndpointDetailResponse> getEndpoint(@PathVariable Long id) {
        MonitoredEndpoint endpoint = endpointRepository.findById(id).orElse(null);
        if (endpoint == null) {
            return ResponseEntity.notFound().build();
        }
        List<CheckHistory> history = checkHistoryRepository.findTop20ByEndpointIdOrderByCheckedAtDesc(id);
        return ResponseEntity.ok(EndpointDetailResponse.from(endpoint, history));
    }

    @PostMapping("/{id}/check")
    public ResponseEntity<EndpointDetailResponse> checkEndpoint(@PathVariable Long id) {
        if (!endpointRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        endpointMonitoringService.checkEndpointNow(id);
        MonitoredEndpoint endpoint = endpointRepository.findById(id).orElse(null);
        if (endpoint == null) {
            return ResponseEntity.notFound().build();
        }
        List<CheckHistory> history = checkHistoryRepository.findTop20ByEndpointIdOrderByCheckedAtDesc(id);
        return ResponseEntity.ok(EndpointDetailResponse.from(endpoint, history));
    }

    @Transactional
    @PostMapping("/{id}/accept-baseline")
    public ResponseEntity<EndpointDetailResponse> acceptBaseline(@PathVariable Long id) {
        MonitoredEndpoint endpoint = endpointRepository.findById(id).orElse(null);
        if (endpoint == null) {
            return ResponseEntity.notFound().build();
        }

        String latestPayload = endpoint.getLatestPayloadJson();
        if (latestPayload == null || latestPayload.isBlank()) {
            return ResponseEntity.badRequest().build();
        }

        String extracted = schemaExtractorService.extractSchemaJson(latestPayload);
        endpoint.setBaselineSchemaJson(extracted);
        endpoint.setStatus("HEALTHY");

        List<DriftAlert> openAlerts = driftAlertRepository.findByEndpointIdOrderByDetectedAtDesc(id);
        for (DriftAlert alert : openAlerts) {
            if (!"RESOLVED".equals(alert.getStatus())) {
                alert.setStatus("RESOLVED");
                driftAlertRepository.save(alert);
            }
        }

        endpointRepository.save(endpoint);
        List<CheckHistory> history = checkHistoryRepository.findTop20ByEndpointIdOrderByCheckedAtDesc(id);
        return ResponseEntity.ok(EndpointDetailResponse.from(endpoint, history));
    }

    @Transactional
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteEndpoint(@PathVariable Long id) {
        if (!endpointRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        checkHistoryRepository.deleteByEndpointId(id);
        driftAlertRepository.deleteByEndpointId(id);
        endpointRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}