package com.beacon.service;

import com.beacon.dao.AlertDao;
import com.beacon.dao.AuditLogDao;
import com.beacon.dao.ContactDao;
import com.beacon.dto.AlertResponse;
import com.beacon.dto.CreateAlertRequest;
import com.beacon.dto.PagedAlertsResponse;
import com.beacon.exception.BusinessRuleException;
import com.beacon.exception.InvalidStatusChangeException;
import com.beacon.exception.ResourceNotFoundException;
import com.beacon.exception.ValidationException;
import com.beacon.model.Alert;
import com.beacon.model.AlertRecipient;
import com.beacon.model.AlertStatus;
import com.beacon.model.AuditEntry;
import com.beacon.model.EmergencyCategory;
import com.beacon.model.EmergencyContact;
import com.beacon.service.comparator.AlertNeedsAttentionOrder;
import com.beacon.service.comparator.AlertSortOption;
import com.beacon.service.event.AlertEvent;
import com.beacon.service.event.AlertEvent.Type;
import com.beacon.service.event.AlertEventPublisher;
import com.beacon.util.DatabaseConnection;
import com.beacon.util.InputValidator;
import java.sql.Connection;
import java.sql.SQLException;
import java.time.Duration;
import java.time.Instant;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.PriorityQueue;
import java.util.function.Predicate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

/**
 * Business logic for creating, reading, and updating SOS alerts.
 */
@Service
public class AlertService {

    private static final Duration DUPLICATE_WINDOW = Duration.ofMinutes(2);

    private final AlertDao alertDao;
    private final ContactDao contactDao;
    private final AlertSender alertSender;
    private final DatabaseConnection databaseConnection;
    private final AuditLogDao auditLogDao;
    private final AlertEventPublisher alertEventPublisher;

    AlertService(
            AlertDao alertDao,
            ContactDao contactDao,
            AlertSender alertSender,
            DatabaseConnection databaseConnection) {
        this(alertDao, contactDao, alertSender, databaseConnection, null, null);
    }

    @Autowired
    public AlertService(
            AlertDao alertDao,
            ContactDao contactDao,
            AlertSender alertSender,
            DatabaseConnection databaseConnection,
            AuditLogDao auditLogDao,
            AlertEventPublisher alertEventPublisher) {
        this.alertDao = alertDao;
        this.contactDao = contactDao;
        this.alertSender = alertSender;
        this.databaseConnection = databaseConnection;
        this.auditLogDao = auditLogDao;
        this.alertEventPublisher = alertEventPublisher;
    }

    public Alert createAlert(int userId, CreateAlertRequest request) {
        InputValidator.validateAlertCreate(request.category(), request.message(), request.locationText());

        EmergencyCategory category = EmergencyCategory.fromString(request.category());
        String trimmedMessage = request.message().trim();
        String normalizedLocation =
                (request.locationText() == null || request.locationText().isBlank())
                        ? null
                        : request.locationText().trim();

        List<EmergencyContact> contacts = contactDao.findAllByUserId(userId);
        if (contacts.isEmpty()) {
            throw new BusinessRuleException(
                    HttpStatus.BAD_REQUEST,
                    "NO_CONTACTS",
                    "Add at least one emergency contact before sending an SOS.");
        }

        // 03-java-concepts-map: Conflict check — blocks accidental duplicate SOS within 2 minutes unless forced
        if (!request.force() && isRecentDuplicate(userId, category, Instant.now())) {
            throw new BusinessRuleException(
                    HttpStatus.CONFLICT,
                    "DUPLICATE_RECENT_ALERT",
                    "You sent a similar alert recently. Send again?");
        }

        Alert alert = new Alert();
        alert.setUserId(userId);
        alert.setCategory(category);
        alert.setPriority(category.getPriority());
        alert.setMessage(trimmedMessage);
        alert.setLocationText(normalizedLocation);
        alert.setStatus(AlertStatus.CREATED);

        // 03-java-concepts-map: JDBC Transaction — insert alert, recipients, and SENT status atomically so partial failures roll back
        try (Connection conn = databaseConnection.getConnection()) {
            conn.setAutoCommit(false);
            try {
                alertDao.insert(conn, alert);
                List<AlertRecipient> recipients = alertSender.send(alert, contacts);
                alertDao.insertRecipients(conn, alert.getId(), recipients);
                alertDao.updateStatus(conn, alert.getId(), userId, AlertStatus.SENT);
                conn.commit();

                alert.setStatus(AlertStatus.SENT);
                alert.setRecipients(recipients);
            } catch (Exception ex) {
                try {
                    conn.rollback();
                } catch (SQLException rollbackEx) {
                    ex.addSuppressed(rollbackEx);
                }
                if (ex instanceof RuntimeException runtimeEx) {
                    throw runtimeEx;
                }
                throw new IllegalStateException("Failed to create alert", ex);
            } finally {
                try {
                    conn.setAutoCommit(true);
                } catch (SQLException ignored) {
                    // Connection is closing
                }
            }
        } catch (SQLException ex) {
            throw new IllegalStateException("Failed to create alert", ex);
        }

        Alert saved = alertDao.findByIdAndUserId(alert.getId(), userId).orElse(alert);
        if (alertEventPublisher != null) {
            int notifiedCount = saved.getRecipients() != null ? saved.getRecipients().size() : contacts.size();
            String details = "Notified " + notifiedCount
                    + (notifiedCount == 1 ? " contact" : " contacts") + " (simulated)";
            // Publish after commit so audit_log and stats cache observe durable data
            alertEventPublisher.publish(new AlertEvent(
                    Type.CREATED,
                    saved.getId() != null ? saved.getId() : 0,
                    userId,
                    null,
                    AlertStatus.SENT,
                    details,
                    saved.getCreatedAt() != null ? saved.getCreatedAt() : Instant.now()));
        }
        return saved;
    }

    public Alert getAlert(int userId, int alertId) {
        return alertDao.findByIdAndUserId(alertId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Alert not found."));
    }

    public List<AuditEntry> getAlertActivity(int userId, int alertId) {
        if (auditLogDao == null) {
            return List.of();
        }
        return auditLogDao.findByAlertIdAndUserId(alertId, userId);
    }

    public List<Alert> getNeedsAttention(int userId, int limit) {
        if (limit < 1 || limit > 10) {
            throw new ValidationException(
                    "Validation failed.",
                    Map.of("limit", "Limit must be between 1 and 10."));
        }
        List<Alert> allAlerts = alertDao.findAllByUserId(userId);
        // PriorityQueue orders open SENT alerts by highest urgency, then oldest wait time
        PriorityQueue<Alert> queue = new PriorityQueue<>(new AlertNeedsAttentionOrder());
        for (Alert alert : allAlerts) {
            if (alert.getStatus() == AlertStatus.SENT) {
                queue.add(alert);
            }
        }
        List<Alert> result = new ArrayList<>(Math.min(limit, queue.size()));
        while (!queue.isEmpty() && result.size() < limit) {
            result.add(queue.poll());
        }
        return result;
    }

    public PagedAlertsResponse listAlerts(
            int userId,
            String sort,
            String category,
            String status,
            String search,
            int page,
            int size) {
        List<Alert> filtered = filterAndSortAlerts(userId, sort, category, status, search);

        int safeSize = Math.min(50, Math.max(1, size));
        int safePage = Math.max(0, page);
        long totalItems = filtered.size();
        int totalPages = totalItems == 0 ? 0 : (int) Math.ceil((double) totalItems / safeSize);

        int fromIndex = safePage * safeSize;
        List<AlertResponse> items = new ArrayList<>();
        if (fromIndex < filtered.size()) {
            int toIndex = Math.min(fromIndex + safeSize, filtered.size());
            for (Alert alert : filtered.subList(fromIndex, toIndex)) {
                items.add(AlertResponse.from(alert));
            }
        }

        return new PagedAlertsResponse(items, safePage, safeSize, totalItems, totalPages);
    }

    public String exportAlertsCsv(
            int userId,
            String sort,
            String category,
            String status,
            String search) {
        List<Alert> alerts = filterAndSortAlerts(userId, sort, category, status, search);
        List<Integer> alertIds = new ArrayList<>(alerts.size());
        for (Alert alert : alerts) {
            if (alert.getId() != null) {
                alertIds.add(alert.getId());
            }
        }

        // Batch-load all recipients in one IN query to avoid N+1 database round-trips
        Map<Integer, List<AlertRecipient>> recipientsByAlert =
                alertDao.findRecipientsByAlertIds(userId, alertIds);

        StringBuilder csv = new StringBuilder("\uFEFF");
        csv.append("ID,Created,Category,Priority,Status,Message,Location,Notified contacts\n");

        for (Alert alert : alerts) {
            int id = alert.getId() != null ? alert.getId() : 0;
            String createdIso = alert.getCreatedAt() != null
                    ? DateTimeFormatter.ISO_INSTANT.format(alert.getCreatedAt())
                    : "";
            String categoryLabel = alert.getCategory() != null ? alert.getCategory().getLabel() : "";
            String statusValue = alert.getStatus() != null ? alert.getStatus().name() : "";

            List<AlertRecipient> recipients = recipientsByAlert.getOrDefault(id, List.of());
            StringBuilder names = new StringBuilder();
            for (int i = 0; i < recipients.size(); i++) {
                if (i > 0) {
                    names.append("; ");
                }
                names.append(recipients.get(i).getContactName());
            }

            csv.append(id).append(',')
                    .append(formatCsvCell(createdIso)).append(',')
                    .append(formatCsvCell(categoryLabel)).append(',')
                    .append(alert.getPriority()).append(',')
                    .append(formatCsvCell(statusValue)).append(',')
                    .append(formatCsvCell(alert.getMessage())).append(',')
                    .append(formatCsvCell(alert.getLocationText())).append(',')
                    .append(formatCsvCell(names.toString()))
                    .append('\n');
        }
        return csv.toString();
    }

    private List<Alert> filterAndSortAlerts(
            int userId,
            String sort,
            String category,
            String status,
            String search) {
        List<Alert> allAlerts = alertDao.findAllByUserId(userId);

        EmergencyCategory categoryFilter =
                (category != null && !category.isBlank()) ? EmergencyCategory.fromString(category) : null;
        AlertStatus statusFilter =
                (status != null && !status.isBlank()) ? AlertStatus.fromString(status) : null;
        String searchQuery =
                (search != null && !search.isBlank()) ? search.trim().toLowerCase(Locale.ROOT) : null;

        // 03-java-concepts-map: Searching/filtering with Predicate
        Predicate<Alert> filter = alert -> {
            if (categoryFilter != null && alert.getCategory() != categoryFilter) {
                return false;
            }
            if (statusFilter != null && alert.getStatus() != statusFilter) {
                return false;
            }
            if (searchQuery != null) {
                boolean matchesMessage = alert.getMessage() != null
                        && alert.getMessage().toLowerCase(Locale.ROOT).contains(searchQuery);
                boolean matchesLocation = alert.getLocationText() != null
                        && alert.getLocationText().toLowerCase(Locale.ROOT).contains(searchQuery);
                return matchesMessage || matchesLocation;
            }
            return true;
        };

        List<Alert> filtered = new ArrayList<>();
        for (Alert alert : allAlerts) {
            if (filter.test(alert)) {
                filtered.add(alert);
            }
        }

        filtered.sort(AlertSortOption.fromString(sort).getComparator());
        return filtered;
    }

    static String formatCsvCell(String rawValue) {
        if (rawValue == null) {
            return "\"\"";
        }
        String safe = rawValue;
        if (!safe.isEmpty()) {
            char first = safe.charAt(0);
            // Guard spreadsheets from formula injection when cells start with =, +, -, or @
            if (first == '=' || first == '+' || first == '-' || first == '@') {
                safe = "'" + safe;
            }
        }
        safe = safe.replace("\"", "\"\"");
        return "\"" + safe + "\"";
    }

    public Alert updateAlertStatus(int userId, int alertId, String nextStatusStr) {
        AlertStatus nextStatus = AlertStatus.fromString(nextStatusStr);

        if (nextStatus != AlertStatus.RESOLVED && nextStatus != AlertStatus.CANCELLED) {
            throw new InvalidStatusChangeException("Status must be RESOLVED or CANCELLED.");
        }

        Alert existing = getAlert(userId, alertId);
        if (!existing.getStatus().canChangeTo(nextStatus)) {
            throw new InvalidStatusChangeException(
                    "Cannot change alert status from " + existing.getStatus() + " to " + nextStatus + ".");
        }

        boolean updated = alertDao.updateStatusByIdAndUserId(alertId, userId, nextStatus);
        if (!updated) {
            throw new ResourceNotFoundException("Alert not found.");
        }

        Alert refreshed = getAlert(userId, alertId);
        if (alertEventPublisher != null) {
            String details = nextStatus == AlertStatus.RESOLVED
                    ? "Marked as resolved"
                    : "Marked as false alarm";
            alertEventPublisher.publish(new AlertEvent(
                    Type.STATUS_CHANGED,
                    alertId,
                    userId,
                    existing.getStatus(),
                    nextStatus,
                    details,
                    Instant.now()));
        }
        return refreshed;
    }

    boolean isRecentDuplicate(int userId, EmergencyCategory category, Instant now) {
        Optional<Alert> latestOpt = alertDao.findLatestByUserIdAndCategory(userId, category);
        if (latestOpt.isEmpty()) {
            return false;
        }
        Instant createdAt = latestOpt.get().getCreatedAt();
        if (createdAt == null) {
            return false;
        }
        Duration elapsed = Duration.between(createdAt, now);
        // Guard against clock skew / future createdAt so negative elapsed time is never flagged forever
        return !elapsed.isNegative() && elapsed.compareTo(DUPLICATE_WINDOW) < 0;
    }
}
