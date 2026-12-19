package com.example.schemachime.service;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import com.example.schemachime.model.DriftAlert;
import com.example.schemachime.model.MonitoredEndpoint;

import static org.junit.jupiter.api.Assertions.*;

class EmailAlertServiceTest {

    private final EmailAlertService service = new EmailAlertService();

    @Test
    void sendDriftAlert_blankApiKey_returnsFalseWithoutThrowing() {
        ReflectionTestUtils.setField(service, "resendApiKey", "");

        MonitoredEndpoint endpoint = new MonitoredEndpoint();
        endpoint.setId(1L);
        endpoint.setUrl("https://example.com/api");
        endpoint.setHttpMethod("GET");

        DriftAlert alert = new DriftAlert();
        alert.setBreakingChangeSummary("Test change");

        boolean result = service.sendDriftAlert("test@example.com", endpoint, alert);

        assertFalse(result);
    }

    @Test
    void sendDriftAlert_nullApiKey_returnsFalseWithoutThrowing() {
        ReflectionTestUtils.setField(service, "resendApiKey", null);

        MonitoredEndpoint endpoint = new MonitoredEndpoint();
        endpoint.setId(1L);
        endpoint.setUrl("https://example.com/api");
        endpoint.setHttpMethod("GET");

        DriftAlert alert = new DriftAlert();
        alert.setBreakingChangeSummary("Test change");

        boolean result = service.sendDriftAlert("test@example.com", endpoint, alert);

        assertFalse(result);
    }

    @Test
    void sendDriftAlert_nullEmail_returnsFalseWithoutThrowing() {
        ReflectionTestUtils.setField(service, "resendApiKey", "some-key");

        MonitoredEndpoint endpoint = new MonitoredEndpoint();
        endpoint.setId(1L);
        endpoint.setUrl("https://example.com/api");
        endpoint.setHttpMethod("GET");

        DriftAlert alert = new DriftAlert();
        alert.setBreakingChangeSummary("Test change");

        boolean result = service.sendDriftAlert(null, endpoint, alert);

        assertFalse(result);
    }
}