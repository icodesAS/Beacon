package com.beacon.service.event;

import com.beacon.service.StatsService;
import org.springframework.stereotype.Component;

/**
 * Observer that clears cached dashboard stats for the user whenever an alert changes.
 */
@Component
public class StatsCacheInvalidator implements AlertEventListener {

    private final StatsService statsService;

    public StatsCacheInvalidator(StatsService statsService) {
        this.statsService = statsService;
    }

    @Override
    public void onAlertEvent(AlertEvent event) {
        statsService.invalidateUser(event.userId());
    }
}
