package com.example.schemachime.controller;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.schemachime.dto.AlertResponse;
import com.example.schemachime.model.DriftAlert;
import com.example.schemachime.model.User;
import com.example.schemachime.repository.DriftAlertRepository;
import com.example.schemachime.repository.UserRepository;

@RestController
@RequestMapping("/api/alerts")
public class AlertController {

    private final DriftAlertRepository driftAlertRepository;
    private final UserRepository userRepository;

    public AlertController(DriftAlertRepository driftAlertRepository, UserRepository userRepository) {
        this.driftAlertRepository = driftAlertRepository;
        this.userRepository = userRepository;
    }

    private User getCurrentUser() {
        Object principal = SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        if (principal instanceof UserDetails) {
            return userRepository.findByEmail(((UserDetails) principal).getUsername());
        }
        return null;
    }

    @GetMapping
    public ResponseEntity<List<AlertResponse>> getAllAlerts() {
        User user = getCurrentUser();
        List<DriftAlert> alerts = driftAlertRepository.findByUserIdOrderByDetectedAtDesc(user.getId());
        List<AlertResponse> responses = alerts.stream()
                .map(AlertResponse::from)
                .collect(Collectors.toList());
        return ResponseEntity.ok(responses);
    }

    @PutMapping("/{id}/resolve")
    public ResponseEntity<AlertResponse> resolveAlert(@PathVariable Long id) {
        User user = getCurrentUser();
        Optional<DriftAlert> optional = driftAlertRepository.findByIdWithEndpoint(id);
        DriftAlert alert = optional.orElse(null);
        if (alert == null || !alert.getEndpoint().getUser().getId().equals(user.getId())) {
            return ResponseEntity.notFound().build();
        }
        alert.setStatus("RESOLVED");
        driftAlertRepository.save(alert);
        return ResponseEntity.ok(AlertResponse.from(alert));
    }
}