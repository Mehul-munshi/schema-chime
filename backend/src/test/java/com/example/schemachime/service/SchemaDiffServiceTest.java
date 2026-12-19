package com.example.schemachime.service;

import java.util.List;

import org.junit.jupiter.api.Test;

import com.fasterxml.jackson.databind.ObjectMapper;

import static org.junit.jupiter.api.Assertions.*;

class SchemaDiffServiceTest {

    private final SchemaDiffService service = new SchemaDiffService(new ObjectMapper());

    @Test
    void identicalSchema_noDrift() {
        String schema = "{\"type\":\"OBJECT\",\"properties\":{\"name\":{\"type\":\"STRING\"},\"age\":{\"type\":\"NUMBER\"}}}";
        List<String> drift = service.detectDrift(schema, schema);
        assertTrue(drift.isEmpty(), "Expected no drift for identical schemas, but got: " + drift);
    }

    @Test
    void removedField_detected() {
        String baseline = "{\"type\":\"OBJECT\",\"properties\":{\"name\":{\"type\":\"STRING\"},\"age\":{\"type\":\"NUMBER\"}}}";
        String latest = "{\"type\":\"OBJECT\",\"properties\":{\"name\":{\"type\":\"STRING\"}}}";
        List<String> drift = service.detectDrift(baseline, latest);
        assertEquals(1, drift.size(), "Expected exactly 1 drift message for removed field");
        assertTrue(drift.get(0).contains("Missing field 'age'"), "Expected missing field message, got: " + drift.get(0));
    }

    @Test
    void typeChange_detected() {
        String baseline = "{\"type\":\"OBJECT\",\"properties\":{\"age\":{\"type\":\"NUMBER\"}}}";
        String latest = "{\"type\":\"OBJECT\",\"properties\":{\"age\":{\"type\":\"STRING\"}}}";
        List<String> drift = service.detectDrift(baseline, latest);
        assertEquals(1, drift.size(), "Expected exactly 1 drift message for type change");
        assertTrue(drift.get(0).contains("changed type from NUMBER to STRING"), "Expected type change message, got: " + drift.get(0));
    }

    @Test
    void nestedObjectChange_detected() {
        String baseline = "{\"type\":\"OBJECT\",\"properties\":{\"address\":{\"type\":\"OBJECT\",\"properties\":{\"city\":{\"type\":\"STRING\"}}}}}";
        String latest = "{\"type\":\"OBJECT\",\"properties\":{\"address\":{\"type\":\"OBJECT\",\"properties\":{\"city\":{\"type\":\"NUMBER\"}}}}}";
        List<String> drift = service.detectDrift(baseline, latest);
        assertEquals(1, drift.size(), "Expected exactly 1 drift message for nested type change");
        assertTrue(drift.get(0).contains("changed type from STRING to NUMBER"), "Expected type change message, got: " + drift.get(0));
        assertTrue(drift.get(0).contains("address.city"), "Expected nested field path in message, got: " + drift.get(0));
    }

    @Test
    void addedField_notDetectedByBaselineComparison() {
        // Current implementation iterates baseline fields only, so added fields in latest are not detected
        String baseline = "{\"type\":\"OBJECT\",\"properties\":{\"name\":{\"type\":\"STRING\"}}}";
        String latest = "{\"type\":\"OBJECT\",\"properties\":{\"name\":{\"type\":\"STRING\"},\"email\":{\"type\":\"STRING\"}}}";
        List<String> drift = service.detectDrift(baseline, latest);
        assertTrue(drift.isEmpty(), "Expected no drift for added field in latest (baseline-only comparison), but got: " + drift);
    }
}