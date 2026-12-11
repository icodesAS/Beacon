package com.beacon.service.comparator;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.beacon.exception.ValidationException;
import org.junit.jupiter.api.Test;

class AlertSortOptionTest {

    @Test
    void parsesNullBlankAndValidSortOptions() {
        assertEquals(AlertSortOption.NEWEST, AlertSortOption.fromString(null));
        assertEquals(AlertSortOption.NEWEST, AlertSortOption.fromString("   "));
        assertEquals(AlertSortOption.NEWEST, AlertSortOption.fromString("newest"));
        assertEquals(AlertSortOption.OLDEST, AlertSortOption.fromString("OLDEST"));
        assertEquals(AlertSortOption.PRIORITY, AlertSortOption.fromString(" Priority "));

        assertInstanceOf(AlertByNewestFirst.class, AlertSortOption.NEWEST.getComparator());
        assertInstanceOf(AlertByOldestFirst.class, AlertSortOption.OLDEST.getComparator());
        assertInstanceOf(AlertByPriority.class, AlertSortOption.PRIORITY.getComparator());
    }

    @Test
    void unknownSortOptionThrowsValidationException() {
        ValidationException ex = assertThrows(
                ValidationException.class,
                () -> AlertSortOption.fromString("random"));

        assertTrue(ex.getFieldErrors().containsKey("sort"));
    }
}
