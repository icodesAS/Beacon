package com.beacon.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.beacon.dao.AlertDao;
import com.beacon.dao.AuditLogDao;
import com.beacon.dao.ContactDao;
import com.beacon.dto.CreateAlertRequest;
import com.beacon.exception.BusinessRuleException;
import com.beacon.exception.InvalidStatusChangeException;
import com.beacon.exception.ValidationException;
import com.beacon.model.Alert;
import com.beacon.model.AlertRecipient;
import com.beacon.model.AlertStatus;
import com.beacon.model.EmergencyCategory;
import com.beacon.model.EmergencyContact;
import com.beacon.model.Relation;
import com.beacon.service.event.AlertEvent;
import com.beacon.service.event.AlertEventPublisher;
import com.beacon.util.DatabaseConnection;
import java.sql.Connection;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class AlertServiceTest {

    @Mock
    private AlertDao alertDao;

    @Mock
    private ContactDao contactDao;

    @Mock
    private DatabaseConnection databaseConnection;

    private AlertService alertService;

    @BeforeEach
    void setUp() {
        alertService = new AlertService(alertDao, contactDao, new SimulatedAlertSender(), databaseConnection);
    }

    @Test
    void createAlertThrowsWhenUserHasNoContacts() {
        when(contactDao.findAllByUserId(7)).thenReturn(List.of());

        BusinessRuleException ex = assertThrows(
                BusinessRuleException.class,
                () -> alertService.createAlert(
                        7, new CreateAlertRequest("MEDICAL", "Need medical help immediately", null, false)));

        assertEquals("NO_CONTACTS", ex.getCode());
    }

    @Test
    void createAlertThrowsOnDuplicateWithinTwoMinutesUnlessForced() throws Exception {
        when(contactDao.findAllByUserId(7)).thenReturn(List.of(sampleContact()));

        Alert recent = new Alert();
        recent.setId(10);
        recent.setCategory(EmergencyCategory.FIRE);
        recent.setCreatedAt(Instant.now().minusSeconds(45));
        when(alertDao.findLatestByUserIdAndCategory(7, EmergencyCategory.FIRE)).thenReturn(Optional.of(recent));

        BusinessRuleException ex = assertThrows(
                BusinessRuleException.class,
                () -> alertService.createAlert(
                        7, new CreateAlertRequest("FIRE", "Smoke in apartment stairwell", "Block B", false)));
        assertEquals("DUPLICATE_RECENT_ALERT", ex.getCode());

        // force = true bypasses duplicate check and commits transaction
        Connection conn = mock(Connection.class);
        when(databaseConnection.getConnection()).thenReturn(conn);
        doAnswer(inv -> {
            Alert a = inv.getArgument(1);
            a.setId(99);
            return a;
        }).when(alertDao).insert(eq(conn), any(Alert.class));

        Alert created = alertService.createAlert(
                7, new CreateAlertRequest("FIRE", "Smoke in apartment stairwell", "Block B", true));

        assertEquals(AlertStatus.SENT, created.getStatus());
        verify(conn).commit();
    }

    @Test
    void isRecentDuplicateRespectsTwoMinuteWindowAndCategory() {
        Instant now = Instant.now();

        Alert inside = new Alert();
        inside.setCreatedAt(now.minusSeconds(119));
        when(alertDao.findLatestByUserIdAndCategory(7, EmergencyCategory.MEDICAL))
                .thenReturn(Optional.of(inside));
        assertTrue(alertService.isRecentDuplicate(7, EmergencyCategory.MEDICAL, now));

        Alert outside = new Alert();
        outside.setCreatedAt(now.minusSeconds(121));
        when(alertDao.findLatestByUserIdAndCategory(7, EmergencyCategory.MEDICAL))
                .thenReturn(Optional.of(outside));
        assertFalse(alertService.isRecentDuplicate(7, EmergencyCategory.MEDICAL, now));

        when(alertDao.findLatestByUserIdAndCategory(7, EmergencyCategory.THEFT))
                .thenReturn(Optional.empty());
        assertFalse(alertService.isRecentDuplicate(7, EmergencyCategory.THEFT, now));
    }

    @Test
    void isRecentDuplicateIgnoresFutureCreatedAt() {
        Instant now = Instant.now();
        Alert future = new Alert();
        future.setCreatedAt(now.plusSeconds(300));
        when(alertDao.findLatestByUserIdAndCategory(7, EmergencyCategory.MEDICAL))
                .thenReturn(Optional.of(future));

        assertFalse(alertService.isRecentDuplicate(7, EmergencyCategory.MEDICAL, now));
    }

    @Test
    void updateAlertStatusRejectsUnknownStatusWith400AndTerminalStateWith409() {
        assertThrows(
                ValidationException.class,
                () -> alertService.updateAlertStatus(7, 1, "GARBAGE"));
        assertThrows(
                InvalidStatusChangeException.class,
                () -> alertService.updateAlertStatus(7, 1, "SENT"));

        Alert resolved = new Alert();
        resolved.setId(1);
        resolved.setUserId(7);
        resolved.setStatus(AlertStatus.RESOLVED);
        when(alertDao.findByIdAndUserId(1, 7)).thenReturn(Optional.of(resolved));

        assertThrows(
                InvalidStatusChangeException.class,
                () -> alertService.updateAlertStatus(7, 1, "CANCELLED"));
    }

    @Test
    void createAlertRollsBackTransactionWhenInsertRecipientsFails() throws Exception {
        when(contactDao.findAllByUserId(7)).thenReturn(List.of(sampleContact()));
        when(alertDao.findLatestByUserIdAndCategory(7, EmergencyCategory.ACCIDENT)).thenReturn(Optional.empty());

        Connection conn = mock(Connection.class);
        when(databaseConnection.getConnection()).thenReturn(conn);
        doAnswer(inv -> {
            Alert a = inv.getArgument(1);
            a.setId(55);
            return a;
        }).when(alertDao).insert(eq(conn), any(Alert.class));
        doThrow(new IllegalStateException("DB insert failed"))
                .when(alertDao)
                .insertRecipients(eq(conn), eq(55), anyList());

        assertThrows(
                IllegalStateException.class,
                () -> alertService.createAlert(
                        7, new CreateAlertRequest("ACCIDENT", "Minor collision near junction", "MG Road", false)));

        verify(conn).setAutoCommit(false);
        verify(conn).rollback();
        verify(conn, never()).commit();
        verify(alertDao, never()).updateStatus(eq(conn), anyInt(), anyInt(), any());
    }

    @Test
    void getNeedsAttentionOrdersOpenAlertsByPriorityOldestCreatedAtAndIdWithLimit() {
        Instant base = Instant.parse("2026-12-01T10:00:00Z");

        Alert p4Sent = makeAlert(10, EmergencyCategory.OTHER, AlertStatus.SENT, base.minusSeconds(500));
        Alert p1Resolved = makeAlert(11, EmergencyCategory.MEDICAL, AlertStatus.RESOLVED, base.minusSeconds(900));
        Alert p1Newer = makeAlert(12, EmergencyCategory.FIRE, AlertStatus.SENT, base.minusSeconds(60));
        Alert p1OlderHigherId = makeAlert(15, EmergencyCategory.MEDICAL, AlertStatus.SENT, base.minusSeconds(300));
        Alert p1OlderLowerId = makeAlert(13, EmergencyCategory.MEDICAL, AlertStatus.SENT, base.minusSeconds(300));
        Alert p2Sent = makeAlert(14, EmergencyCategory.ACCIDENT, AlertStatus.SENT, base.minusSeconds(400));

        when(alertDao.findAllByUserId(7))
                .thenReturn(List.of(p4Sent, p1Resolved, p1Newer, p1OlderHigherId, p1OlderLowerId, p2Sent));

        List<Alert> top4 = alertService.getNeedsAttention(7, 4);

        assertEquals(4, top4.size());
        assertEquals(13, top4.get(0).getId());
        assertEquals(15, top4.get(1).getId());
        assertEquals(12, top4.get(2).getId());
        assertEquals(14, top4.get(3).getId());

        assertThrows(ValidationException.class, () -> alertService.getNeedsAttention(7, 0));
        assertThrows(ValidationException.class, () -> alertService.getNeedsAttention(7, 11));
    }

    @Test
    void exportAlertsCsvIncludesBomBulkRecipientsEscapingAndInjectionProtection() {
        Instant created = Instant.parse("2026-12-01T12:00:00Z");
        Alert alert1 = makeAlert(101, EmergencyCategory.MEDICAL, AlertStatus.SENT, created);
        alert1.setMessage("=CMD() \"urgent\", help");
        alert1.setLocationText("+Room 12");

        Alert alert2 = makeAlert(102, EmergencyCategory.OTHER, AlertStatus.RESOLVED, created.minusSeconds(60));
        alert2.setMessage("@ping -check");
        alert2.setLocationText(null);

        when(alertDao.findAllByUserId(7)).thenReturn(List.of(alert1, alert2));

        AlertRecipient r1 = new AlertRecipient();
        r1.setAlertId(101);
        r1.setContactName("Priya Nair");
        AlertRecipient r2 = new AlertRecipient();
        r2.setAlertId(101);
        r2.setContactName("=Malicious");
        when(alertDao.findRecipientsByAlertIds(eq(7), anyList())).thenReturn(Map.of(101, List.of(r1, r2)));

        String csv = alertService.exportAlertsCsv(7, "newest", null, null, null);

        assertTrue(csv.startsWith("\uFEFFID,Created,Category,Priority,Status,Message,Location,Notified contacts\n"));
        assertTrue(csv.contains("\"'=CMD() \"\"urgent\"\", help\""));
        assertTrue(csv.contains("\"'+Room 12\""));
        assertTrue(csv.contains("\"Priya Nair; =Malicious\""));
        assertTrue(csv.contains("\"'@ping -check\""));
        // Verify recipients loaded in a single bulk query
        verify(alertDao).findRecipientsByAlertIds(eq(7), anyList());
    }

    @Test
    void createAndUpdateStatusPublishObserverEventsAfterSuccess() throws Exception {
        AuditLogDao auditLogDao = mock(AuditLogDao.class);
        AlertEventPublisher publisher = mock(AlertEventPublisher.class);
        AlertService serviceWithEvents = new AlertService(
                alertDao, contactDao, new SimulatedAlertSender(), databaseConnection, auditLogDao, publisher);

        when(contactDao.findAllByUserId(7)).thenReturn(List.of(sampleContact()));
        when(alertDao.findLatestByUserIdAndCategory(7, EmergencyCategory.MEDICAL)).thenReturn(Optional.empty());

        Connection conn = mock(Connection.class);
        when(databaseConnection.getConnection()).thenReturn(conn);
        doAnswer(inv -> {
            Alert a = inv.getArgument(1);
            a.setId(88);
            return a;
        }).when(alertDao).insert(eq(conn), any(Alert.class));

        serviceWithEvents.createAlert(7, new CreateAlertRequest("MEDICAL", "Breathing trouble now", null, false));

        ArgumentCaptor<AlertEvent> createdCaptor = ArgumentCaptor.forClass(AlertEvent.class);
        verify(publisher).publish(createdCaptor.capture());
        assertEquals(AlertEvent.Type.CREATED, createdCaptor.getValue().type());
        assertEquals(88, createdCaptor.getValue().alertId());
        assertEquals(AlertStatus.SENT, createdCaptor.getValue().newStatus());

        Alert sentAlert = makeAlert(88, EmergencyCategory.MEDICAL, AlertStatus.SENT, Instant.now());
        when(alertDao.findByIdAndUserId(88, 7)).thenReturn(Optional.of(sentAlert));
        when(alertDao.updateStatusByIdAndUserId(88, 7, AlertStatus.RESOLVED)).thenReturn(true);

        serviceWithEvents.updateAlertStatus(7, 88, "RESOLVED");

        verify(publisher, org.mockito.Mockito.times(2)).publish(createdCaptor.capture());
        AlertEvent statusEvent = createdCaptor.getAllValues().get(2);
        assertEquals(AlertEvent.Type.STATUS_CHANGED, statusEvent.type());
        assertEquals(AlertStatus.SENT, statusEvent.oldStatus());
        assertEquals(AlertStatus.RESOLVED, statusEvent.newStatus());
    }

    private Alert makeAlert(int id, EmergencyCategory category, AlertStatus status, Instant createdAt) {
        Alert alert = new Alert();
        alert.setId(id);
        alert.setUserId(7);
        alert.setCategory(category);
        alert.setPriority(category.getPriority());
        alert.setMessage("Message " + id);
        alert.setStatus(status);
        alert.setCreatedAt(createdAt);
        return alert;
    }

    private EmergencyContact sampleContact() {
        EmergencyContact contact = new EmergencyContact();
        contact.setId(1);
        contact.setUserId(7);
        contact.setName("Priya Nair");
        contact.setPhone("9876543210");
        contact.setRelation(Relation.PARENT);
        return contact;
    }
}
