package com.example.schemachime.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record CreateEndpointRequest(
        @NotBlank(message = "url is required")
        @Pattern(regexp = "^https?://.+", message = "URL must start with http:// or https://")
        String url,
        @Pattern(regexp = "^(GET|POST|PUT|PATCH|DELETE|HEAD)$", message = "httpMethod must be GET, POST, PUT, PATCH, DELETE, or HEAD")
        String httpMethod,
        String headersJson,
        String requestBody,
        @Min(value = 10, message = "pollingIntervalSeconds must be at least 10")
        Integer pollingIntervalSeconds,
        @NotBlank(message = "alertEmail is required")
        @Email(message = "alertEmail must be a valid email") String alertEmail
) {
}