package com.example.schemachime.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CreateEndpointRequest(
        @NotBlank(message = "url is required")
        @Pattern(regexp = "^https?://.+", message = "URL must start with http:// or https://")
        @Size(max = 2048, message = "url must not exceed 2048 characters")
        String url,
        @Pattern(regexp = "^(GET|POST|PUT|PATCH|DELETE|HEAD)$", message = "httpMethod must be GET, POST, PUT, PATCH, DELETE, or HEAD")
        String httpMethod,
        @Size(max = 65536, message = "headersJson must not exceed 65536 characters")
        String headersJson,
        @Size(max = 1048576, message = "requestBody must not exceed 1048576 characters")
        String requestBody,
        @Min(value = 10, message = "pollingIntervalSeconds must be at least 10")
        Integer pollingIntervalSeconds,
        @NotBlank(message = "alertEmail is required")
        @Email(message = "alertEmail must be a valid email") String alertEmail
) {
}