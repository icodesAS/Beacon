package com.beacon.dao;

import com.beacon.model.AuditEntry;
import java.util.List;

/**
 * Data access contract for alert audit log entries. Queries are scoped by userId.
 */
public interface AuditLogDao {

    AuditEntry insert(AuditEntry entry);

    List<AuditEntry> findByAlertIdAndUserId(int alertId, int userId);
}
