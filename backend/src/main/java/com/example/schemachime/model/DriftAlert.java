package com.example.schemachime.model;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

@Entity
@Table(
        name = "drift_alerts",
        indexes = {
                @Index(name = "idx_drift_alerts_endpoint_detected_at", columnList = "endpoint_id, detected_at"),
                @Index(name = "idx_drift_alerts_detected_at", columnList = "detected_at"),
                @Index(name = "idx_drift_alerts_user_id", columnList = "user_id")
        }
)
public class DriftAlert {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "endpoint_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private MonitoredEndpoint endpoint;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(name = "detected_at", nullable = false)
    private LocalDateTime detectedAt;

    @Column(name = "breaking_change_summary", columnDefinition = "TEXT")
    private String breakingChangeSummary;

    @Column(name = "email_sent_to")
    private String emailSentTo;

    @Column(name = "email_sent", nullable = false)
    private boolean emailSent;

    @Column(nullable = false)
    private String status = "UNRESOLVED";

    public DriftAlert() {
    }

    public DriftAlert(Long id, MonitoredEndpoint endpoint, LocalDateTime detectedAt, String breakingChangeSummary,
            String emailSentTo, boolean emailSent, String status) {
        this.id = id;
        this.endpoint = endpoint;
        this.detectedAt = detectedAt;
        this.breakingChangeSummary = breakingChangeSummary;
        this.emailSentTo = emailSentTo;
        this.emailSent = emailSent;
        this.status = status;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public MonitoredEndpoint getEndpoint() {
        return endpoint;
    }

    public void setEndpoint(MonitoredEndpoint endpoint) {
        this.endpoint = endpoint;
    }

    public LocalDateTime getDetectedAt() {
        return detectedAt;
    }

    public void setDetectedAt(LocalDateTime detectedAt) {
        this.detectedAt = detectedAt;
    }

    public String getBreakingChangeSummary() {
        return breakingChangeSummary;
    }

    public void setBreakingChangeSummary(String breakingChangeSummary) {
        this.breakingChangeSummary = breakingChangeSummary;
    }

    public String getEmailSentTo() {
        return emailSentTo;
    }

    public void setEmailSentTo(String emailSentTo) {
        this.emailSentTo = emailSentTo;
    }

    public boolean isEmailSent() {
        return emailSent;
    }

    public void setEmailSent(boolean emailSent) {
        this.emailSent = emailSent;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }
}
