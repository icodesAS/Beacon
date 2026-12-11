package com.beacon.model;

import com.beacon.exception.ValidationException;
import java.util.Locale;
import java.util.Map;

/**
 * Lifecycle statuses for an SOS alert with explicit state transition rules.
 * Concept (03-java-concepts-map): Rule-based processing & Enum behavior — centralizes valid status transitions.
 */
public enum AlertStatus {
    CREATED,
    SENT,
    RESOLVED,
    CANCELLED;

    public boolean canChangeTo(AlertStatus next) {
        if (next == null) {
            return false;
        }
        return switch (this) {
            case CREATED -> next == SENT;
            case SENT -> next == RESOLVED || next == CANCELLED;
            case RESOLVED, CANCELLED -> false;
        };
    }

    public static AlertStatus fromString(String value) {
        if (value == null || value.isBlank()) {
            throw new ValidationException(
                    "Please select a valid alert status.",
                    Map.of("status", "Please select a valid alert status."));
        }
        try {
            return AlertStatus.valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new ValidationException(
                    "Please select a valid alert status.",
                    Map.of("status", "Please select a valid alert status."));
        }
    }
}
