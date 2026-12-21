package com.example.schemachime.controller;

import java.net.http.HttpClient;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;

import com.example.schemachime.dto.PublicCheckRequest;
import com.example.schemachime.security.GuestRateLimiter;
import com.example.schemachime.service.EndpointMonitoringService;
import com.example.schemachime.service.SchemaExtractorService;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

@RestController
@RequestMapping("/api/public")
public class PublicCheckController {

    private static final int MAX_PREVIEW_CHARS = 500;
    private static final long MAX_BODY_BYTES = 1_048_576; // 1 MB

    private final GuestRateLimiter rateLimiter;
    private final SchemaExtractorService schemaExtractorService;
    private final EndpointMonitoringService endpointMonitoringService;
    private final RestClient restClient;
    private final ObjectMapper objectMapper;

    public PublicCheckController(GuestRateLimiter rateLimiter,
                                 SchemaExtractorService schemaExtractorService,
                                 EndpointMonitoringService endpointMonitoringService,
                                 ObjectMapper objectMapper) {
        this.rateLimiter = rateLimiter;
        this.schemaExtractorService = schemaExtractorService;
        this.endpointMonitoringService = endpointMonitoringService;
        this.objectMapper = objectMapper;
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

    @PostMapping("/check")
    public ResponseEntity<?> check(@Valid @RequestBody PublicCheckRequest request,
                                   HttpServletRequest httpRequest) {
        String clientIp = resolveClientIp(httpRequest);

        int remaining = rateLimiter.tryConsume(clientIp);
        if (remaining < 0) {
            return ResponseEntity.status(429)
                    .body(Map.of("error", "Free trial limit reached (3 checks). Sign up to monitor APIs continuously and receive email alerts."));
        }

        endpointMonitoringService.validateTargetUrl(request.url());

        int httpStatus = 0;
        String responseBody = null;
        boolean bodyTooLarge = false;
        try {
            var spec = restClient.method(HttpMethod.valueOf(request.httpMethod() != null ? request.httpMethod() : "GET"))
                    .uri(request.url());

            if (request.headersJson() != null && !request.headersJson().isBlank()) {
                spec = spec.headers(headers -> {
                    try {
                        JsonNode headersNode = objectMapper.readTree(request.headersJson());
                        var fieldNames = headersNode.fieldNames();
                        while (fieldNames.hasNext()) {
                            String key = fieldNames.next();
                            headers.add(key, headersNode.get(key).asText());
                        }
                    } catch (Exception e) {
                        // ignore malformed headersJson
                    }
                });
            }

            if (request.requestBody() != null && !request.requestBody().isBlank()) {
                spec = spec.body(request.requestBody());
            }

            var response = spec.retrieve().toEntity(String.class);
            httpStatus = response.getStatusCode().value();

            String body = response.getBody() != null ? response.getBody() : "";
            if (body.getBytes(StandardCharsets.UTF_8).length > MAX_BODY_BYTES) {
                bodyTooLarge = true;
            } else {
                responseBody = body;
            }
        } catch (Exception e) {
            httpStatus = 0;
        }

        if (bodyTooLarge) {
            return ResponseEntity.status(400)
                    .body(Map.of("error", "Target response exceeds the 1 MB guest preview limit."));
        }

        int checksRemaining = rateLimiter.checksRemaining(clientIp);

        String extractedSchema = null;
        if (httpStatus > 0 && responseBody != null && !responseBody.isBlank()) {
            try {
                extractedSchema = schemaExtractorService.extractSchemaJson(responseBody);
            } catch (Exception e) {
                // schema extraction failed; return null schema
            }
        }

        String preview = responseBody != null ? truncate(responseBody, MAX_PREVIEW_CHARS) : null;

        return ResponseEntity.ok(new PublicCheckResponse(httpStatus, extractedSchema, preview, checksRemaining));
    }

    private String resolveClientIp(HttpServletRequest request) {
        String xff = request.getHeader("X-Forwarded-For");
        if (xff != null && !xff.isBlank()) {
            String first = xff.split(",")[0].trim();
            if (!first.isBlank()) {
                return first;
            }
        }
        String remote = request.getRemoteAddr();
        return remote != null ? remote : "unknown";
    }

    private String truncate(String s, int max) {
        if (s == null) return null;
        if (s.length() <= max) return s;
        return s.substring(0, max) + "\u2026";
    }

    public record PublicCheckResponse(
            Integer httpStatus,
            String extractedSchemaJson,
            String rawPayloadPreview,
            Integer checksRemaining
    ) {
    }
}