package com.example.schemachime.service;

import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import com.example.schemachime.model.MonitoredEndpoint;

@Service
public class EmailAlertService {

    private final JavaMailSender mailSender;

    public EmailAlertService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public boolean sendDriftAlert(MonitoredEndpoint endpoint, java.util.List<String> breakingChanges) {
        String to = endpoint.getAlertEmail();
        if (to == null || to.isBlank()) {
            return false;
        }

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setTo(to);
            message.setSubject("Schema Drift Detected - Endpoint #" + endpoint.getId());
            StringBuilder body = new StringBuilder();
            body.append("Schema drift detected for endpoint: ").append(endpoint.getUrl()).append("\n");
            body.append("Endpoint ID: ").append(endpoint.getId()).append("\n\n");
            body.append("Breaking changes:\n");
            for (String change : breakingChanges) {
                body.append("- ").append(change).append("\n");
            }
            message.setText(body.toString());

            mailSender.send(message);
            return true;
        } catch (Exception e) {
            System.err.println("WARNING: Failed to send drift alert email to " + to + ": " + e.getMessage());
            return false;
        }
    }
}
