package com.beacon.service.comparator;

import com.beacon.exception.ValidationException;
import com.beacon.model.Alert;
import java.util.Comparator;
import java.util.Locale;
import java.util.Map;

/**
 * Strategy pattern via enum: each sort option encapsulates its own Comparator<Alert>.
 */
public enum AlertSortOption {
    NEWEST(new AlertByNewestFirst()),
    OLDEST(new AlertByOldestFirst()),
    PRIORITY(new AlertByPriority());

    private final Comparator<Alert> comparator;

    AlertSortOption(Comparator<Alert> comparator) {
        this.comparator = comparator;
    }

    public Comparator<Alert> getComparator() {
        return comparator;
    }

    public static AlertSortOption fromString(String value) {
        if (value == null || value.isBlank()) {
            return NEWEST;
        }
        try {
            return AlertSortOption.valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new ValidationException(
                    "Sort must be newest, oldest, or priority.",
                    Map.of("sort", "Sort must be newest, oldest, or priority."));
        }
    }
}
