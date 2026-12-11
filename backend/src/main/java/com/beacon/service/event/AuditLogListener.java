package com.beacon.service.event;

import com.beacon.dao.AuditLogDao;
import com.beacon.model.AuditEntry;
import com.beacon.service.event.AlertEvent.Type;
import org.springframework.stereotype.Component;

/**
 * Observer that writes an audit_log entry whenever an alert is created or changes status.
 */
@Component
public class AuditLogListener implements AlertEventListener {

    private final AuditLogDao auditLogDao;

    public AuditLogListener(AuditLogDao auditLogDao) {
        this.auditLogDao = auditLogDao;
    }

    @Override
    public void onAlertEvent(AlertEvent event) {
        AuditEntry entry = new AuditEntry();
        entry.setAlertId(event.alertId());
        entry.setUserId(event.userId());
        entry.setAction(event.type() == Type.CREATED ? "ALERT_CREATED" : "STATUS_CHANGED");
        entry.setOldStatus(event.oldStatus() != null ? event.oldStatus().name() : null);
        entry.setNewStatus(event.newStatus() != null ? event.newStatus().name() : null);
        entry.setDetails(event.details());
        auditLogDao.insert(entry);
    }
}
