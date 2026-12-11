package com.beacon.dto;

import com.beacon.model.Alert;
import com.beacon.model.AlertRecipient;
import com.beacon.model.AuditEntry;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * Public SOS alert payload returned by /api/alerts endpoints.
 */
public record AlertResponse(
        int id,
        String category,
        String categoryLabel,
        int priority,
        String message,
        String locationText,
        String status,
        Instant createdAt,
        Instant updatedAt,
        List<AlertRecipientResponse> recipients,
        List<AlertActivityResponse> activity) {

    public static AlertResponse from(Alert alert) {
        return from(alert, List.of());
    }

    public static AlertResponse from(Alert alert, List<AuditEntry> activityEntries) {
        List<AlertRecipient> sourceRecipients = alert.getRecipients();
        List<AlertRecipientResponse> recipientResponses = new ArrayList<>(sourceRecipients.size());
        for (AlertRecipient recipient : sourceRecipients) {
            recipientResponses.add(AlertRecipientResponse.from(recipient));
        }
        List<AlertActivityResponse> activityResponses = new ArrayList<>();
        if (activityEntries != null) {
            for (AuditEntry entry : activityEntries) {
                activityResponses.add(AlertActivityResponse.from(entry));
            }
        }
        return new AlertResponse(
                alert.getId() != null ? alert.getId() : 0,
                alert.getCategory().name(),
                alert.getCategory().getLabel(),
                alert.getPriority(),
                alert.getMessage(),
                alert.getLocationText(),
                alert.getStatus().name(),
                alert.getCreatedAt(),
                alert.getUpdatedAt(),
                recipientResponses,
                activityResponses);
    }
}
