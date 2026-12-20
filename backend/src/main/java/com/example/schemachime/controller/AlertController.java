package com.example.schemachime.controller;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.schemachime.dto.AlertResponse;
import com.example.schemachime.model.DriftAlert;
import com.example.schemachime.model.MonitoredEndpoint;
import com.example.schemachime.model.User;
import com.example.schemachime.repository.DriftAlertRepository;
import com.example.schemachime.repository.MonitoredEndpointRepository;
import com.example.schemachime.repository.UserRepository;
import com.example.schemachime.service.EmailAlertService;

@RestController
@RequestMapping("/api/alerts")
public class AlertController {

    private final DriftAlertRepository driftAlertRepository;
    private final UserRepository userRepository;
    private final MonitoredEndpointRepository endpointRepository;
    private final EmailAlertService emailAlertService;

    public AlertController(DriftAlertRepository driftAlertRepository, UserRepository userRepository,
            MonitoredEndpointRepository endpointRepository, EmailAlertService emailAlertService) {
        this.driftAlertRepository = driftAlertRepository;
        this.userRepository = userRepository;
        this.endpointRepository = endpointRepository;
        this.emailAlertService = emailAlertService;
    }

    private User getCurrentUser() {
        Object principal = SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        if (principal instanceof UserDetails) {
            User user = userRepository.findByEmail(((UserDetails) principal).getUsername());
            if (user == null) {
                throw new IllegalArgumentException("Authentication required");
            }
            return user;
        }
        throw new IllegalArgumentException("Authentication required");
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
        if (alert == null || alert.getEndpoint() == null || alert.getEndpoint().getUser() == null
                || !alert.getEndpoint().getUser().getId().equals(user.getId())) {
            return ResponseEntity.notFound().build();
        }
        alert.setStatus("RESOLVED");
        driftAlertRepository.save(alert);
        return ResponseEntity.ok(AlertResponse.from(alert));
    }

    @PostMapping("/test-email")
    public ResponseEntity<?> testEmail() {
        User user = getCurrentUser();
        if (user == null || user.getEmail() == null || user.getEmail().isBlank()) {
            return ResponseEntity.badRequest().body("No email associated with current user");
        }

        MonitoredEndpoint endpoint = endpointRepository.findByUserIdOrderByCreatedAtDesc(user.getId()).stream()
                .findFirst()
                .orElseGet(() -> {
                    MonitoredEndpoint mock = new MonitoredEndpoint();
                    mock.setId(0L);
                    mock.setUrl("https://example.com/api");
                    mock.setHttpMethod("GET");
                    mock.setUser(user);
                    return mock;
                });

        DriftAlert testAlert = new DriftAlert();
        testAlert.setEndpoint(endpoint);
        testAlert.setDetectedAt(java.time.LocalDateTime.now());
        testAlert.setBreakingChangeSummary("Field 'currency' changed type from STRING to NULL; Missing required field 'shippingAddress.zipCode'");
        testAlert.setEmailSentTo(user.getEmail());
        testAlert.setEmailSent(false);
        testAlert.setStatus("UNRESOLVED");

        boolean sent = emailAlertService.sendDriftAlert(user.getEmail(), endpoint, testAlert);
        if (sent) {
            return ResponseEntity.ok().body("Test drift alert email sent to " + user.getEmail());
        } else {
            return ResponseEntity.status(500).body("Failed to send test email. Please try again later.");
        }
    }
}