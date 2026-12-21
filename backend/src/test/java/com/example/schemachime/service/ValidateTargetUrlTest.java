package com.example.schemachime.service;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import com.example.schemachime.repository.CheckHistoryRepository;
import com.example.schemachime.repository.DriftAlertRepository;
import com.example.schemachime.repository.MonitoredEndpointRepository;

class ValidateTargetUrlTest {

    private EndpointMonitoringService service;

    @BeforeEach
    void setUp() {
        MonitoredEndpointRepository repo = Mockito.mock(MonitoredEndpointRepository.class);
        CheckHistoryRepository chkRepo = Mockito.mock(CheckHistoryRepository.class);
        DriftAlertRepository alrRepo = Mockito.mock(DriftAlertRepository.class);
        service = new EndpointMonitoringService(
                repo, chkRepo, alrRepo,
                new SchemaExtractorService(new com.fasterxml.jackson.databind.ObjectMapper()),
                new SchemaDiffService(new com.fasterxml.jackson.databind.ObjectMapper()),
                new EmailAlertService(),
                new com.fasterxml.jackson.databind.ObjectMapper(),
                Mockito.mock(org.springframework.transaction.PlatformTransactionManager.class)
        );
    }

    @Test
    void acceptsPublicHttpUrl() {
        assertDoesNotThrow(() -> service.validateTargetUrl("http://example.com/api"));
    }

    @Test
    void acceptsPublicHttpsUrl() {
        assertDoesNotThrow(() -> service.validateTargetUrl("https://example.com/v1/check"));
    }

    @Test
    void rejectsLocalhost() {
        assertThrows(IllegalArgumentException.class, () -> service.validateTargetUrl("http://localhost:8080/"));
    }

    @Test
    void rejectsLoopbackIp() {
        assertThrows(IllegalArgumentException.class, () -> service.validateTargetUrl("http://127.0.0.1/"));
    }

    @Test
    void rejectsPrivate10Range() {
        assertThrows(IllegalArgumentException.class, () -> service.validateTargetUrl("http://10.0.0.1/"));
    }

    @Test
    void rejectsLinkLocal169() {
        assertThrows(IllegalArgumentException.class, () -> service.validateTargetUrl("http://169.254.169.254/"));
    }

    @Test
    void rejectsPrivate192168Range() {
        assertThrows(IllegalArgumentException.class, () -> service.validateTargetUrl("http://192.168.1.1/"));
    }

    @Test
    void rejectsIpv6UniqueLocalFc00() {
        assertThrows(IllegalArgumentException.class, () -> service.validateTargetUrl("http://[fc00::1]/"));
    }

    @Test
    void rejectsIpv6UniqueLocalFd00() {
        assertThrows(IllegalArgumentException.class, () -> service.validateTargetUrl("http://[fd00::1]/"));
    }

    @Test
    void rejectsFileScheme() {
        assertThrows(IllegalArgumentException.class, () -> service.validateTargetUrl("file:///etc/passwd"));
    }

    @Test
    void rejectsFtpScheme() {
        assertThrows(IllegalArgumentException.class, () -> service.validateTargetUrl("ftp://example.com/file"));
    }

    @Test
    void rejectsBlankUrl() {
        assertThrows(IllegalArgumentException.class, () -> service.validateTargetUrl(""));
        assertThrows(IllegalArgumentException.class, () -> service.validateTargetUrl("   "));
        assertThrows(IllegalArgumentException.class, () -> service.validateTargetUrl(null));
    }
}