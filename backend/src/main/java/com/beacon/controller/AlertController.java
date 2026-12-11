package com.beacon.controller;

import com.beacon.dto.AlertResponse;
import com.beacon.dto.CreateAlertRequest;
import com.beacon.dto.PagedAlertsResponse;
import com.beacon.dto.UpdateAlertStatusRequest;
import com.beacon.model.Alert;
import com.beacon.model.AuditEntry;
import com.beacon.security.SessionConstants;
import com.beacon.service.AlertService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST controller for creating, reading, and updating SOS alerts.
 */
@RestController
@RequestMapping("/api/alerts")
@Tag(name = "Alerts", description = "SOS alert creation and status management")
public class AlertController {

    private static final MediaType TEXT_CSV_UTF8 = MediaType.parseMediaType("text/csv; charset=UTF-8");

    private final AlertService alertService;

    public AlertController(AlertService alertService) {
        this.alertService = alertService;
    }

    @PostMapping
    @Operation(summary = "Create and send a simulated SOS alert")
    public ResponseEntity<AlertResponse> createAlert(
            @RequestBody CreateAlertRequest body,
            HttpServletRequest request) {
        int userId = getUserId(request);
        Alert created = alertService.createAlert(userId, body);
        return ResponseEntity.status(HttpStatus.CREATED).body(AlertResponse.from(created));
    }

    @GetMapping
    @Operation(summary = "List user SOS alerts with optional filtering, sorting, and pagination")
    public ResponseEntity<PagedAlertsResponse> listAlerts(
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search,
            @RequestParam(required = false, defaultValue = "0") int page,
            @RequestParam(required = false, defaultValue = "10") int size,
            HttpServletRequest request) {
        int userId = getUserId(request);
        return ResponseEntity.ok(alertService.listAlerts(userId, sort, category, status, search, page, size));
    }

    @GetMapping("/attention")
    @Operation(summary = "List open SENT SOS alerts ordered by urgency and wait time")
    public ResponseEntity<List<AlertResponse>> getNeedsAttention(
            @RequestParam(required = false, defaultValue = "5") int limit,
            HttpServletRequest request) {
        int userId = getUserId(request);
        List<Alert> openAlerts = alertService.getNeedsAttention(userId, limit);
        List<AlertResponse> response = openAlerts.stream()
                .map(AlertResponse::from)
                .toList();
        return ResponseEntity.ok(response);
    }

    @GetMapping("/export")
    @Operation(summary = "Export filtered user SOS alerts as a CSV file")
    public ResponseEntity<byte[]> exportAlertsCsv(
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search,
            HttpServletRequest request) {
        int userId = getUserId(request);
        String csv = alertService.exportAlertsCsv(userId, sort, category, status, search);
        byte[] body = csv.getBytes(StandardCharsets.UTF_8);
        String filename = "beacon-alerts-" + LocalDate.now(ZoneOffset.UTC) + ".csv";
        return ResponseEntity.ok()
                .contentType(TEXT_CSV_UTF8)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .body(body);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a single SOS alert with its notified recipients and activity timeline")
    public ResponseEntity<AlertResponse> getAlert(
            @PathVariable int id,
            HttpServletRequest request) {
        int userId = getUserId(request);
        Alert alert = alertService.getAlert(userId, id);
        List<AuditEntry> activity = alertService.getAlertActivity(userId, id);
        return ResponseEntity.ok(AlertResponse.from(alert, activity));
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Update an SOS alert status to RESOLVED or CANCELLED")
    public ResponseEntity<AlertResponse> updateAlertStatus(
            @PathVariable int id,
            @RequestBody UpdateAlertStatusRequest body,
            HttpServletRequest request) {
        int userId = getUserId(request);
        Alert updated = alertService.updateAlertStatus(userId, id, body.status());
        List<AuditEntry> activity = alertService.getAlertActivity(userId, id);
        return ResponseEntity.ok(AlertResponse.from(updated, activity));
    }

    private int getUserId(HttpServletRequest request) {
        return (int) request.getSession(false).getAttribute(SessionConstants.USER_ID_ATTR);
    }
}
