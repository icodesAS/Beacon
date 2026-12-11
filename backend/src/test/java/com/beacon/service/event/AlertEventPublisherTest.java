package com.beacon.service.event;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

import com.beacon.model.AlertStatus;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;

class AlertEventPublisherTest {

    @Test
    void failingListenerDoesNotBreakRemainingListenersOrCaller() {
        AlertEventListener failingListener = mock(AlertEventListener.class);
        AlertEventListener healthyListener = mock(AlertEventListener.class);

        AlertEvent event = new AlertEvent(
                AlertEvent.Type.CREATED,
                10,
                7,
                null,
                AlertStatus.SENT,
                "Notified 2 contacts (simulated)",
                Instant.now());

        doThrow(new RuntimeException("Simulated audit DB outage"))
                .when(failingListener)
                .onAlertEvent(event);

        AlertEventPublisher publisher = new AlertEventPublisher(List.of(failingListener, healthyListener));

        assertDoesNotThrow(() -> publisher.publish(event));
        verify(failingListener).onAlertEvent(event);
        verify(healthyListener).onAlertEvent(event);
    }
}
