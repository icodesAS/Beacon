package com.beacon.dto;

import com.beacon.model.AuditEntry;
import java.time.Instant;

/**
 * Single timeline entry returned inside AlertResponse.activity for an alert's detail view.
 */
public record AlertActivityResponse(
        int id,
        String action,
        String label,
        String oldStatus,
        String newStatus,
        String details,
        Instant createdAt) {

    public static AlertActivityResponse from(AuditEntry entry) {
        return new AlertActivityResponse(
                entry.getId() != null ? entry.getId() : 0,
                entry.getAction(),
                resolveLabel(entry.getAction(), entry.getNewStatus()),
                entry.getOldStatus(),
                entry.getNewStatus(),
                entry.getDetails(),
                entry.getCreatedAt());
    }

    private static String resolveLabel(String action, String newStatus) {
        if ("ALERT_CREATED".equals(action)) {
            return "Alert created and sent";
        }
        if ("STATUS_CHANGED".equals(action)) {
            if ("RESOLVED".equals(newStatus)) {
                return "Marked as resolved";
            }
            if ("CANCELLED".equals(newStatus)) {
                return "Marked as false alarm";
            }
            if (newStatus != null) {
                return "Status changed to " + newStatus;
            }
        }
        return action != null ? action : "Activity";
    }
}
