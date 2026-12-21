package com.example.schemachime.controller;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;

import com.example.schemachime.service.EndpointMonitoringService;

class CronControllerTest {

    private CronController controller;
    private EndpointMonitoringService service;

    @BeforeEach
    void setUp() {
        service = mock(EndpointMonitoringService.class);
        controller = new CronController(service);
        // Set the private field via reflection for testing
        java.lang.reflect.Field field;
        try {
            field = CronController.class.getDeclaredField("cronSecret");
            field.setAccessible(true);
        } catch (NoSuchFieldException e) {
            throw new RuntimeException(e);
        }
    }

    @Test
    void rejectsMissingSecretHeader() throws Exception {
        java.lang.reflect.Field field = CronController.class.getDeclaredField("cronSecret");
        field.setAccessible(true);
        field.set(controller, "test-secret-123");

        ResponseEntity<Void> response = controller.poll(null);
        assertEquals(401, response.getStatusCode().value());
    }

    @Test
    void rejectsBlankSecretHeader() throws Exception {
        java.lang.reflect.Field field = CronController.class.getDeclaredField("cronSecret");
        field.setAccessible(true);
        field.set(controller, "test-secret-123");

        ResponseEntity<Void> response = controller.poll("");
        assertEquals(401, response.getStatusCode().value());
    }

    @Test
    void rejectsWrongSecret() throws Exception {
        java.lang.reflect.Field field = CronController.class.getDeclaredField("cronSecret");
        field.setAccessible(true);
        field.set(controller, "test-secret-123");

        ResponseEntity<Void> response = controller.poll("wrong-secret");
        assertEquals(401, response.getStatusCode().value());
    }

    @Test
    void acceptsMatchingSecret() throws Exception {
        java.lang.reflect.Field field = CronController.class.getDeclaredField("cronSecret");
        field.setAccessible(true);
        field.set(controller, "test-secret-123");

        ResponseEntity<Void> response = controller.poll("test-secret-123");
        assertEquals(200, response.getStatusCode().value());
        verify(service, times(1)).pollDueEndpoints();
    }

    @Test
    void returns500WhenServerSecretBlank() throws Exception {
        java.lang.reflect.Field field = CronController.class.getDeclaredField("cronSecret");
        field.setAccessible(true);
        field.set(controller, "   ");

        ResponseEntity<Void> response = controller.poll("anything");
        assertEquals(500, response.getStatusCode().value());
    }
}