package com.example.schemachime.model;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(
        name = "monitored_endpoints",
        indexes = {
                @Index(name = "idx_monitored_endpoints_user_id", columnList = "user_id"),
                @Index(name = "idx_monitored_endpoints_last_checked_at", columnList = "last_checked_at")
        }
)
public class MonitoredEndpoint {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String url;

    @Column(nullable = false)
    private String httpMethod;

    @Column(columnDefinition = "TEXT")
    private String headersJson;

    @Column(columnDefinition = "TEXT")
    private String requestBody;

    @Column(name = "polling_interval_seconds")
    private Integer pollingIntervalSeconds;

    @Column(name = "alert_email")
    private String alertEmail;

    private String status = "HEALTHY";

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "baseline_schema_json", columnDefinition = "json")
    private String baselineSchemaJson;

    @Column(name = "latest_payload_json", columnDefinition = "TEXT")
    private String latestPayloadJson;

    @Column(name = "last_checked_at")
    private LocalDateTime lastCheckedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Version
    private Long version;

    @ManyToOne
    @JoinColumn(name = "user_id")
    private User user;

    public MonitoredEndpoint() {
    }

    public MonitoredEndpoint(Long id, String url, String httpMethod, String headersJson, String requestBody,
            Integer pollingIntervalSeconds, String alertEmail, String status, String baselineSchemaJson,
            String latestPayloadJson, LocalDateTime lastCheckedAt, LocalDateTime createdAt) {
        this.id = id;
        this.url = url;
        this.httpMethod = httpMethod;
        this.headersJson = headersJson;
        this.requestBody = requestBody;
        this.pollingIntervalSeconds = pollingIntervalSeconds;
        this.alertEmail = alertEmail;
        this.status = status;
        this.baselineSchemaJson = baselineSchemaJson;
        this.latestPayloadJson = latestPayloadJson;
        this.lastCheckedAt = lastCheckedAt;
        this.createdAt = createdAt;
    }

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getUrl() {
        return url;
    }

    public void setUrl(String url) {
        this.url = url;
    }

    public String getHttpMethod() {
        return httpMethod;
    }

    public void setHttpMethod(String httpMethod) {
        this.httpMethod = httpMethod;
    }

    public String getHeadersJson() {
        return headersJson;
    }

    public void setHeadersJson(String headersJson) {
        this.headersJson = headersJson;
    }

    public String getRequestBody() {
        return requestBody;
    }

    public void setRequestBody(String requestBody) {
        this.requestBody = requestBody;
    }

    public Integer getPollingIntervalSeconds() {
        return pollingIntervalSeconds;
    }

    public void setPollingIntervalSeconds(Integer pollingIntervalSeconds) {
        this.pollingIntervalSeconds = pollingIntervalSeconds;
    }

    public String getAlertEmail() {
        return alertEmail;
    }

    public void setAlertEmail(String alertEmail) {
        this.alertEmail = alertEmail;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getBaselineSchemaJson() {
        return baselineSchemaJson;
    }

    public void setBaselineSchemaJson(String baselineSchemaJson) {
        this.baselineSchemaJson = baselineSchemaJson;
    }

    public String getLatestPayloadJson() {
        return latestPayloadJson;
    }

    public void setLatestPayloadJson(String latestPayloadJson) {
        this.latestPayloadJson = latestPayloadJson;
    }

    public LocalDateTime getLastCheckedAt() {
        return lastCheckedAt;
    }

    public void setLastCheckedAt(LocalDateTime lastCheckedAt) {
        this.lastCheckedAt = lastCheckedAt;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }
}
