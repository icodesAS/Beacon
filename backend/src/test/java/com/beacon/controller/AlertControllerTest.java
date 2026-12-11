package com.beacon.controller;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.startsWith;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.beacon.dto.AlertResponse;
import com.beacon.dto.PagedAlertsResponse;
import com.beacon.exception.ValidationException;
import com.beacon.model.Alert;
import com.beacon.model.AlertRecipient;
import com.beacon.model.AlertStatus;
import com.beacon.model.AuditEntry;
import com.beacon.model.EmergencyCategory;
import com.beacon.model.Relation;
import com.beacon.security.SessionConstants;
import com.beacon.service.AlertService;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(AlertController.class)
class AlertControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AlertService alertService;

    @Test
    void createAlertWithoutSessionReturns401() throws Exception {
        mockMvc.perform(post("/api/alerts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"category\":\"MEDICAL\",\"message\":\"Need help now\",\"force\":false}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
    }

    @Test
    void createAlertWithSessionReturns201() throws Exception {
        Alert alert = sampleAlert(12, AlertStatus.SENT);
        when(alertService.createAlert(eq(7), any())).thenReturn(alert);

        MockHttpSession session = sessionFor(7);

        mockMvc.perform(post("/api/alerts")
                        .session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"category\":\"MEDICAL\",\"message\":\"Need urgent medical help\",\"locationText\":\"Home\",\"force\":false}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(12))
                .andExpect(jsonPath("$.category").value("MEDICAL"))
                .andExpect(jsonPath("$.categoryLabel").value("Medical"))
                .andExpect(jsonPath("$.priority").value(1))
                .andExpect(jsonPath("$.status").value("SENT"))
                .andExpect(jsonPath("$.recipients[0].contactName").value("Priya Nair"));
    }

    @Test
    void listAlertsWithSessionReturnsPagedResponse() throws Exception {
        AlertResponse item = AlertResponse.from(sampleAlert(12, AlertStatus.SENT));
        PagedAlertsResponse paged = new PagedAlertsResponse(List.of(item), 0, 10, 1, 1);
        when(alertService.listAlerts(7, "newest", "MEDICAL", null, null, 0, 10)).thenReturn(paged);

        MockHttpSession session = sessionFor(7);

        mockMvc.perform(get("/api/alerts")
                        .session(session)
                        .param("sort", "newest")
                        .param("category", "MEDICAL")
                        .param("page", "0")
                        .param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].id").value(12))
                .andExpect(jsonPath("$.items[0].activity").isArray())
                .andExpect(jsonPath("$.items[0].activity").isEmpty())
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(10))
                .andExpect(jsonPath("$.totalItems").value(1))
                .andExpect(jsonPath("$.totalPages").value(1));
    }

    @Test
    void getAlertReturnsActivityTimeline() throws Exception {
        Alert alert = sampleAlert(12, AlertStatus.RESOLVED);
        AuditEntry entry = new AuditEntry();
        entry.setId(5);
        entry.setAlertId(12);
        entry.setUserId(7);
        entry.setAction("ALERT_CREATED");
        entry.setNewStatus("SENT");
        entry.setDetails("Notified 1 contact (simulated)");
        entry.setCreatedAt(Instant.now());

        when(alertService.getAlert(7, 12)).thenReturn(alert);
        when(alertService.getAlertActivity(7, 12)).thenReturn(List.of(entry));

        MockHttpSession session = sessionFor(7);

        mockMvc.perform(get("/api/alerts/12").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(12))
                .andExpect(jsonPath("$.activity[0].action").value("ALERT_CREATED"))
                .andExpect(jsonPath("$.activity[0].label").value("Alert created and sent"));
    }

    @Test
    void getNeedsAttentionAndBadLimitHandledCorrectly() throws Exception {
        MockHttpSession session = sessionFor(7);
        Alert openAlert = sampleAlert(15, AlertStatus.SENT);
        when(alertService.getNeedsAttention(7, 5)).thenReturn(List.of(openAlert));
        when(alertService.getNeedsAttention(7, 99))
                .thenThrow(new ValidationException("Validation failed.", Map.of("limit", "Limit must be between 1 and 10.")));

        mockMvc.perform(get("/api/alerts/attention").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(15))
                .andExpect(jsonPath("$[0].status").value("SENT"));

        mockMvc.perform(get("/api/alerts/attention").session(session).param("limit", "99"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.fieldErrors.limit").exists());
    }

    @Test
    void exportCsvReturnsAttachmentWithUtf8BomAndContentType() throws Exception {
        MockHttpSession session = sessionFor(7);
        when(alertService.exportAlertsCsv(7, "priority", "MEDICAL", null, "help"))
                .thenReturn("\uFEFFID,Created,Category,Priority,Status,Message,Location,Notified contacts\n");

        mockMvc.perform(get("/api/alerts/export")
                        .session(session)
                        .param("sort", "priority")
                        .param("category", "MEDICAL")
                        .param("search", "help"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_TYPE, containsString("text/csv")))
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION, containsString("attachment; filename=\"beacon-alerts-")))
                .andExpect(content().string(startsWith("\uFEFFID,Created,Category")));
    }

    @Test
    void updateStatusWithSessionReturns200() throws Exception {
        Alert alert = sampleAlert(12, AlertStatus.RESOLVED);
        when(alertService.updateAlertStatus(7, 12, "RESOLVED")).thenReturn(alert);

        MockHttpSession session = sessionFor(7);

        mockMvc.perform(patch("/api/alerts/12/status")
                        .session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"RESOLVED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(12))
                .andExpect(jsonPath("$.status").value("RESOLVED"));
    }

    @Test
    void badQueryEnumNonNumericPathAndMalformedJsonReturn400() throws Exception {
        MockHttpSession session = sessionFor(7);

        when(alertService.listAlerts(7, null, "ABC", null, null, 0, 10))
                .thenThrow(new ValidationException(
                        "Please select a valid emergency category.",
                        Map.of("category", "Please select a valid emergency category.")));

        mockMvc.perform(get("/api/alerts").session(session).param("category", "ABC"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.fieldErrors.category").exists());

        mockMvc.perform(get("/api/alerts/not-a-number").session(session))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.fieldErrors.id").exists());

        mockMvc.perform(post("/api/alerts")
                        .session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{bad-json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
    }

    private MockHttpSession sessionFor(int userId) {
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(SessionConstants.USER_ID_ATTR, userId);
        return session;
    }

    private Alert sampleAlert(int id, AlertStatus status) {
        AlertRecipient recipient = new AlertRecipient();
        recipient.setId(1);
        recipient.setAlertId(id);
        recipient.setContactName("Priya Nair");
        recipient.setContactPhone("9876543210");
        recipient.setContactRelation(Relation.PARENT);
        recipient.setNotifiedAt(Instant.now());

        Alert alert = new Alert();
        alert.setId(id);
        alert.setUserId(7);
        alert.setCategory(EmergencyCategory.MEDICAL);
        alert.setPriority(1);
        alert.setMessage("Need urgent medical help");
        alert.setLocationText("Home");
        alert.setStatus(status);
        alert.setCreatedAt(Instant.now());
        alert.setUpdatedAt(Instant.now());
        alert.setRecipients(List.of(recipient));
        return alert;
    }
}
