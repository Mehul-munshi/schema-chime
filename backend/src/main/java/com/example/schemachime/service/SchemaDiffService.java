package com.example.schemachime.service;

import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;

import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

@Service
public class SchemaDiffService {

    private final ObjectMapper objectMapper;

    public SchemaDiffService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public List<String> detectDrift(String baselineSchemaJson, String latestSchemaJson) {
        List<String> driftMessages = new ArrayList<>();
        try {
            JsonNode baseline = objectMapper.readTree(baselineSchemaJson);
            JsonNode latest = objectMapper.readTree(latestSchemaJson);
            compareNodes(baseline, latest, "", driftMessages);
        } catch (Exception e) {
            throw new RuntimeException("Failed to compare schemas", e);
        }
        return driftMessages;
    }

    private void compareNodes(JsonNode baseline, JsonNode latest, String path, List<String> messages) {
        if (baseline == null || baseline.isNull() || latest == null || latest.isNull()) {
            return;
        }

        String baselineType = baseline.has("type") ? baseline.get("type").asText() : "UNKNOWN";
        String latestType = latest.has("type") ? latest.get("type").asText() : "UNKNOWN";

        if ("UNKNOWN".equals(baselineType)) {
            return;
        }

        String fieldPath = path.isEmpty() ? "root" : path;

        if (!baselineType.equals(latestType)) {
            messages.add(String.format("Field '%s' changed type from %s to %s", fieldPath, baselineType, latestType));
            return;
        }

        if ("OBJECT".equals(baselineType)) {
            JsonNode baselineProps = baseline.get("properties");
            JsonNode latestProps = latest.get("properties");

            if (baselineProps != null && baselineProps.isObject()) {
                Iterator<String> fieldNames = baselineProps.fieldNames();
                while (fieldNames.hasNext()) {
                    String fieldName = fieldNames.next();
                    String newPath = path.isEmpty() ? fieldName : path + "." + fieldName;
                    JsonNode baselineChild = baselineProps.get(fieldName);
                    JsonNode latestChild = latestProps != null ? latestProps.get(fieldName) : null;

                    if (latestChild == null) {
                        messages.add(String.format("Missing field '%s'", newPath));
                    } else {
                        compareNodes(baselineChild, latestChild, newPath, messages);
                    }
                }
            }
        } else if ("ARRAY".equals(baselineType)) {
            JsonNode baselineElement = baseline.get("elementSchema");
            JsonNode latestElement = latest.get("elementSchema");
            if (baselineElement != null && latestElement != null) {
                compareNodes(baselineElement, latestElement, path + "[]", messages);
            }
        }
    }
}
