package com.beacon.service.event;

/**
 * Observer interface for components reacting to alert lifecycle events.
 */
public interface AlertEventListener {

    void onAlertEvent(AlertEvent event);
}
