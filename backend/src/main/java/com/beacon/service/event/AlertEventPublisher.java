package com.beacon.service.event;

import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * Explicit Observer-pattern publisher so the pattern stays clear without Spring event magic.
 * Listener errors are logged and isolated so they never break the caller's SOS or status update.
 */
@Component
public class AlertEventPublisher {

    private static final Logger log = LoggerFactory.getLogger(AlertEventPublisher.class);

    private final List<AlertEventListener> listeners;

    public AlertEventPublisher(List<AlertEventListener> listeners) {
        this.listeners = listeners;
    }

    public void publish(AlertEvent event) {
        for (AlertEventListener listener : listeners) {
            try {
                listener.onAlertEvent(event);
            } catch (Exception ex) {
                log.error(
                        "AlertEventListener {} failed for alertId={}: {}",
                        listener.getClass().getSimpleName(),
                        event.alertId(),
                        ex.getMessage(),
                        ex);
            }
        }
    }
}
