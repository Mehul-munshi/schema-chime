package com.example.schemachime.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import com.example.schemachime.model.DriftAlert;
import com.example.schemachime.model.MonitoredEndpoint;

import java.time.Duration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;

@Service
public class EmailAlertService {

    private static final Logger log = LoggerFactory.getLogger(EmailAlertService.class);

    @Value("${resend.api-key:}")
    private String resendApiKey;

    @Value("${resend.from-email:Schema Chime <onboarding@resend.dev>}")
    private String fromEmail;

    @Value("${app.frontend-url:http://localhost:5173}")
    private String frontendUrl;

    private final RestClient restClient;

    public EmailAlertService() {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(5));
        requestFactory.setReadTimeout(Duration.ofSeconds(10));
        this.restClient = RestClient.builder()
                .requestFactory(requestFactory)
                .baseUrl("https://api.resend.com")
                .build();
    }

    public boolean sendDriftAlert(String toEmail, MonitoredEndpoint endpoint, DriftAlert alert) {
        if (resendApiKey == null || resendApiKey.isBlank()) {
            log.warn("[EmailAlertService] RESEND_API_KEY not set — skipping email.");
            return false;
        }
        if (toEmail == null || toEmail.isBlank()) {
            log.warn("[EmailAlertService] No recipient email — skipping email for endpoint {}", endpoint.getId());
            return false;
        }
        try {
            String subject = "Schema Drift Detected - Endpoint #" + endpoint.getId();
            String html = buildHtml(endpoint, alert);
            String body = "{\"from\":\"" + escJson(fromEmail) + "\",\"to\":[\"" + escJson(toEmail) + "\"],\"subject\":\"" + escJson(subject) + "\",\"html\":\"" + escJson(html) + "\"}";
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(resendApiKey);
            ResponseEntity<String> resp = restClient.post().uri("/emails").body(new HttpEntity<>(body, headers)).retrieve().toEntity(String.class);
            if (resp.getStatusCode().is2xxSuccessful()) {
                log.info("[EmailAlertService] Drift alert email sent.");
                return true;
            }
            log.warn("[EmailAlertService] Resend API returned status {}", resp.getStatusCode());
            return false;
        } catch (Exception e) {
            log.warn("[EmailAlertService] Failed to send drift alert email.", e);
            return false;
        }
    }

    private String buildHtml(MonitoredEndpoint endpoint, DriftAlert alert) {
        StringBuilder h = new StringBuilder();
        h.append("<!DOCTYPE html><html><head><meta charset=\"UTF-8\"><style>");
        h.append("body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;line-height:1.6;color:#1e293b}");
        h.append(".container{max-width:600px;margin:0 auto;padding:24px}");
        h.append(".header{background:linear-gradient(135deg,#4f46e5,#4f46e5);color:#fff;padding:24px;border-radius:8px 8px 0 0}");
        h.append(".header h1{margin:0;font-size:18px}");
        h.append(".content{background:#fff;padding:24px;border:1px solid #e2e8f0;border-top:none}");
        h.append(".card{background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:16px;margin:16px 0}");
        h.append(".lbl{font-size:12px;text-transform:uppercase;color:#64748b;font-weight:600;letter-spacing:.05em}");
        h.append(".val{font-size:16px;font-weight:600;color:#1e293b;margin-top:4px;word-break:break-all}");
        h.append(".drift{background:#fef2f2;border:1px solid #fecaca;border-radius:6px;padding:16px;margin:16px 0}");
        h.append(".drift h3{margin:0 0 12px 0;font-size:14px;color:#991b1b;text-transform:uppercase;letter-spacing:.05em}");
        h.append(".item{margin:8px 0;padding-left:20px;position:relative;color:#450a0a}");
        h.append(".item::before{content:'\\\\u25B8';position:absolute;left:0;color:#dc2626;font-weight:bold}");
        h.append(".cta{display:inline-block;background:#4f46e5;color:#fff;text-decoration:none;padding:12px 24px;border-radius:6px;font-weight:600;margin:16px 0}");
        h.append(".cta:hover{background:#4338ca}");
        h.append(".footer{margin-top:24px;padding-top:16px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b}");
        h.append("</style></head><body><div class=\"container\">");
        h.append("<div class=\"header\"><h1>Schema Drift Detected</h1></div>");
        h.append("<div class=\"content\">");
        h.append("<div class=\"card\"><div class=\"lbl\">Endpoint</div><div class=\"val\">").append(escHtml(endpoint.getUrl())).append("</div></div>");
        h.append("<div class=\"card\"><div class=\"lbl\">HTTP Method</div><div class=\"val\">").append(escHtml(endpoint.getHttpMethod())).append("</div></div>");
        h.append("<div class=\"drift\"><h3>What Changed</h3>");
        String summary = alert.getBreakingChangeSummary();
        if (summary != null && !summary.isBlank()) {
            for (String c : summary.split(";\\\\s*")) {
                if (!c.isBlank()) h.append("<div class=\"item\">").append(escHtml(c.trim())).append("</div>");
            }
        } else {
            h.append("<div class=\"item\">Schema drift detected.</div>");
        }
        h.append("</div>");
        h.append("<div style=\"text-align:center\"><a href=\"").append(frontendUrl).append("/endpoints/").append(endpoint.getId())
                .append("\" class=\"cta\">View Endpoint Details</a></div>");
        h.append("</div>");
        h.append("<div class=\"footer\">Detected at: ").append(alert.getDetectedAt() != null ? alert.getDetectedAt() : "Unknown");
        h.append("<br>You are receiving this because you are monitoring this endpoint on Schema Chime.");
        h.append("</div></div></body></html>");
        return h.toString();
    }

    private String escJson(String v) {
        if (v == null) return "";
        return v.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n").replace("\r", "\\r");
    }

    private String escHtml(String v) {
        if (v == null) return "";
        return v.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;").replace("'", "&#39;");
    }
}