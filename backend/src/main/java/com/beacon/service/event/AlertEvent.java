package com.beacon.service.event;

import com.beacon.model.AlertStatus;
import java.time.Instant;

/**
 * Domain event published after an alert is committed or its status changes.
 */
public record AlertEvent(
        Type type,
        int alertId,
        int userId,
        AlertStatus oldStatus,
        AlertStatus newStatus,
        String details,
        Instant occurredAt) {

    public enum Type {
        CREATED,
        STATUS_CHANGED
    }
}
