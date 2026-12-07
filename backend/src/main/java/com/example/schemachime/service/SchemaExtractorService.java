package com.example.schemachime.service;

import java.util.Iterator;

import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;

@Service
public class SchemaExtractorService {

    private final ObjectMapper objectMapper;

    public SchemaExtractorService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public String extractSchemaJson(String rawPayloadJson) {
        try {
            JsonNode root = objectMapper.readTree(rawPayloadJson);
            ObjectNode schema = buildSchemaNode(root);
            return objectMapper.writerWithDefaultPrettyPrinter().writeValueAsString(schema);
        } catch (Exception e) {
            throw new RuntimeException("Failed to extract schema from payload", e);
        }
    }

    private ObjectNode buildSchemaNode(JsonNode node) {
        ObjectNode schema = objectMapper.createObjectNode();

        if (node == null || node.isNull()) {
            schema.put("type", "NULL");
            return schema;
        }

        if (node.isObject()) {
            schema.put("type", "OBJECT");
            ObjectNode properties = objectMapper.createObjectNode();
            Iterator<String> fieldNames = node.fieldNames();
            while (fieldNames.hasNext()) {
                String key = fieldNames.next();
                properties.set(key, buildSchemaNode(node.get(key)));
            }
            schema.set("properties", properties);
            return schema;
        }

        if (node.isArray()) {
            schema.put("type", "ARRAY");
            if (node.size() > 0) {
                schema.set("elementSchema", buildSchemaNode(node.get(0)));
            } else {
                ObjectNode unknownElement = objectMapper.createObjectNode();
                unknownElement.put("type", "UNKNOWN");
                schema.set("elementSchema", unknownElement);
            }
            return schema;
        }

        if (node.isTextual()) {
            schema.put("type", "STRING");
            return schema;
        }

        if (node.isNumber()) {
            schema.put("type", "NUMBER");
            return schema;
        }

        if (node.isBoolean()) {
            schema.put("type", "BOOLEAN");
            return schema;
        }

        schema.put("type", "UNKNOWN");
        return schema;
    }
}
