package com.beacon.model;

import com.beacon.exception.ValidationException;
import java.util.Locale;
import java.util.Map;

/**
 * Allowed relationship types for emergency contacts.
 * Concept (03-java-concepts-map): Enum with display behavior.
 */
public enum Relation {
    PARENT("Parent"),
    SIBLING("Sibling"),
    FRIEND("Friend"),
    NEIGHBOR("Neighbor"),
    DOCTOR("Doctor"),
    OTHER("Other");

    private final String label;

    Relation(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }

    public static Relation fromString(String value) {
        if (value == null || value.isBlank()) {
            throw new ValidationException(
                    "Please select a valid relation.",
                    Map.of("relation", "Please select a valid relation."));
        }
        try {
            return Relation.valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new ValidationException(
                    "Please select a valid relation.",
                    Map.of("relation", "Please select a valid relation."));
        }
    }
}
