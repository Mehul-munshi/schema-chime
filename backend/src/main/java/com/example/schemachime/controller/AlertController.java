package com.example.schemachime.controller;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.schemachime.dto.AlertResponse;
import com.example.schemachime.model.DriftAlert;
import com.example.schemachime.repository.DriftAlertRepository;

@RestController
@RequestMapping("/api/alerts")
public class AlertController {

    private final DriftAlertRepository driftAlertRepository;

    public AlertController(DriftAlertRepository driftAlertRepository) {
        this.driftAlertRepository = driftAlertRepository;
    }

    @GetMapping
    public ResponseEntity<List<AlertResponse>> getAllAlerts() {
        List<DriftAlert> alerts = driftAlertRepository.findAllWithEndpointOrderByDetectedAtDesc();
        List<AlertResponse> responses = alerts.stream()
                .map(AlertResponse::from)
                .collect(Collectors.toList());
        return ResponseEntity.ok(responses);
    }

    @PutMapping("/{id}/resolve")
    public ResponseEntity<AlertResponse> resolveAlert(@PathVariable Long id) {
        Optional<DriftAlert> optional = driftAlertRepository.findByIdWithEndpoint(id);
        DriftAlert alert = optional.orElse(null);
        if (alert == null) {
            return ResponseEntity.notFound().build();
        }
        alert.setStatus("RESOLVED");
        driftAlertRepository.save(alert);
        return ResponseEntity.ok(AlertResponse.from(alert));
    }
}