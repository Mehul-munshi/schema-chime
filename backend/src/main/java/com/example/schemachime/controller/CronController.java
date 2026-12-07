package com.example.schemachime.controller;

import java.util.Map;
import java.util.Objects;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.schemachime.service.EndpointMonitoringService;

@RestController
@RequestMapping("/api")
public class CronController {

    private final EndpointMonitoringService endpointMonitoringService;

    @Value("${app.cron.secret:dev-secret}")
    private String cronSecret;

    public CronController(EndpointMonitoringService endpointMonitoringService) {
        this.endpointMonitoringService = endpointMonitoringService;
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, String>> health() {
        return ResponseEntity.ok(Map.of("status", "UP"));
    }

    @PostMapping("/cron/poll")
    public ResponseEntity<Void> poll(@RequestHeader(name = "X-Cron-Secret", required = false) String provided) {
        if (!Objects.equals(cronSecret, provided)) {
            return ResponseEntity.status(401).build();
        }
        endpointMonitoringService.pollDueEndpoints();
        return ResponseEntity.ok().build();
    }
}