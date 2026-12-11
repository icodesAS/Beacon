package com.beacon.service.event;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

import com.beacon.dao.AuditLogDao;
import com.beacon.model.AlertStatus;
import com.beacon.model.AuditEntry;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

class AuditLogListenerTest {

    @Test
    void writesAuditEntryForCreatedAndStatusChangedEvents() {
        AuditLogDao auditLogDao = mock(AuditLogDao.class);
        AuditLogListener listener = new AuditLogListener(auditLogDao);

        AlertEvent created = new AlertEvent(
                AlertEvent.Type.CREATED,
                42,
                7,
                null,
                AlertStatus.SENT,
                "Notified 3 contacts (simulated)",
                Instant.now());
        listener.onAlertEvent(created);

        ArgumentCaptor<AuditEntry> captor = ArgumentCaptor.forClass(AuditEntry.class);
        verify(auditLogDao).insert(captor.capture());
        AuditEntry entry1 = captor.getValue();
        assertEquals(42, entry1.getAlertId());
        assertEquals(7, entry1.getUserId());
        assertEquals("ALERT_CREATED", entry1.getAction());
        assertNull(entry1.getOldStatus());
        assertEquals("SENT", entry1.getNewStatus());
        assertEquals("Notified 3 contacts (simulated)", entry1.getDetails());

        AlertEvent resolved = new AlertEvent(
                AlertEvent.Type.STATUS_CHANGED,
                42,
                7,
                AlertStatus.SENT,
                AlertStatus.RESOLVED,
                "Marked as resolved",
                Instant.now());
        listener.onAlertEvent(resolved);

        ArgumentCaptor<AuditEntry> captor2 = ArgumentCaptor.forClass(AuditEntry.class);
        verify(auditLogDao, org.mockito.Mockito.times(2)).insert(captor2.capture());
        AuditEntry entry2 = captor2.getAllValues().get(1);
        assertEquals("STATUS_CHANGED", entry2.getAction());
        assertEquals("SENT", entry2.getOldStatus());
        assertEquals("RESOLVED", entry2.getNewStatus());
        assertEquals("Marked as resolved", entry2.getDetails());
    }
}
