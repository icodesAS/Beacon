package com.beacon.service;

import com.beacon.dao.AlertDao;
import com.beacon.dao.ContactDao;
import com.beacon.dto.StatsSummaryResponse;
import com.beacon.dto.StatsSummaryResponse.CategoryCount;
import com.beacon.dto.StatsSummaryResponse.DailyCount;
import com.beacon.dto.StatsSummaryResponse.LastAlertSummary;
import com.beacon.dto.StatsSummaryResponse.StatusCount;
import com.beacon.model.Alert;
import com.beacon.model.AlertStatus;
import com.beacon.model.EmergencyCategory;
import com.beacon.model.EmergencyContact;
import com.beacon.service.comparator.AlertByNewestFirst;
import com.beacon.util.LruCache;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

/**
 * Computes dashboard analytics for a user's SOS alerts and emergency contacts.
 */
@Service
public class StatsService {

    private static final int CACHE_CAPACITY = 100;
    private static final Duration CACHE_TTL = Duration.ofSeconds(60);

    public record StatsKey(int userId, ZoneId zone) {}

    private record CachedStats(StatsSummaryResponse summary, Instant cachedAt) {}

    private final AlertDao alertDao;
    private final ContactDao contactDao;
    private final Clock clock;
    private final LruCache<StatsKey, CachedStats> cache = new LruCache<>(CACHE_CAPACITY);

    @Autowired
    public StatsService(AlertDao alertDao, ContactDao contactDao) {
        this(alertDao, contactDao, Clock.systemUTC());
    }

    StatsService(AlertDao alertDao, ContactDao contactDao, Clock clock) {
        this.alertDao = alertDao;
        this.contactDao = contactDao;
        this.clock = clock;
    }

    public StatsSummaryResponse getSummary(int userId) {
        return getSummary(userId, ZoneOffset.UTC);
    }

    public void invalidateUser(int userId) {
        cache.removeIf(key -> key.userId() == userId);
    }

    public StatsSummaryResponse getSummary(int userId, ZoneId zone) {
        ZoneId effectiveZone = zone != null ? zone : ZoneOffset.UTC;
        StatsKey cacheKey = new StatsKey(userId, effectiveZone);
        Instant now = clock.instant();

        CachedStats cached = cache.get(cacheKey);
        if (cached != null) {
            Duration age = Duration.between(cached.cachedAt(), now);
            // Ignore stale or future-stamped entries beyond the 60-second TTL
            if (!age.isNegative() && age.compareTo(CACHE_TTL) < 0) {
                return cached.summary();
            }
        }

        List<Alert> alerts = alertDao.findAllByUserId(userId);
        List<EmergencyContact> contacts = contactDao.findAllByUserId(userId);

        int totalAlerts = alerts.size();
        int contactCount = contacts.size();

        // Use caller's requested time zone so month/day boundaries match the user's local clock
        YearMonth currentMonth = YearMonth.now(clock.withZone(effectiveZone));
        LocalDate today = LocalDate.now(clock.withZone(effectiveZone));
        LocalDate windowStart = today.minusDays(29);

        int alertsThisMonth = 0;

        // 03-java-concepts-map: HashMap and TreeMap stats grouping
        Map<EmergencyCategory, Integer> categoryCounts = new HashMap<>();
        Map<AlertStatus, Integer> statusCounts = new HashMap<>();
        Map<LocalDate, Integer> dailyCounts = new TreeMap<>();
        for (int i = 0; i < 30; i++) {
            dailyCounts.put(windowStart.plusDays(i), 0);
        }

        for (Alert alert : alerts) {
            if (alert.getCategory() != null) {
                categoryCounts.put(
                        alert.getCategory(),
                        categoryCounts.getOrDefault(alert.getCategory(), 0) + 1);
            }
            if (alert.getStatus() != null) {
                statusCounts.put(
                        alert.getStatus(),
                        statusCounts.getOrDefault(alert.getStatus(), 0) + 1);
            }
            Instant createdAt = alert.getCreatedAt();
            if (createdAt != null) {
                LocalDate localDate = createdAt.atZone(effectiveZone).toLocalDate();
                if (YearMonth.from(localDate).equals(currentMonth)) {
                    alertsThisMonth++;
                }
                if (!localDate.isBefore(windowStart) && !localDate.isAfter(today)) {
                    dailyCounts.put(localDate, dailyCounts.getOrDefault(localDate, 0) + 1);
                }
            }
        }

        LastAlertSummary lastAlert = null;
        if (!alerts.isEmpty()) {
            List<Alert> sorted = new ArrayList<>(alerts);
            sorted.sort(new AlertByNewestFirst());
            Alert newest = sorted.get(0);
            lastAlert = new LastAlertSummary(
                    newest.getId() != null ? newest.getId() : 0,
                    newest.getCategory().name(),
                    newest.getCategory().getLabel(),
                    newest.getPriority(),
                    newest.getStatus().name(),
                    newest.getCreatedAt());
        }

        List<CategoryCount> byCategory = new ArrayList<>();
        for (EmergencyCategory category : EmergencyCategory.values()) {
            int count = categoryCounts.getOrDefault(category, 0);
            if (count > 0) {
                byCategory.add(new CategoryCount(category.name(), category.getLabel(), count));
            }
        }

        List<StatusCount> byStatus = new ArrayList<>();
        for (AlertStatus status : AlertStatus.values()) {
            int count = statusCounts.getOrDefault(status, 0);
            if (count > 0) {
                byStatus.add(new StatusCount(status.name(), count));
            }
        }

        List<DailyCount> last30Days = new ArrayList<>(30);
        for (Map.Entry<LocalDate, Integer> entry : dailyCounts.entrySet()) {
            last30Days.add(new DailyCount(entry.getKey().toString(), entry.getValue()));
        }

        StatsSummaryResponse summary = new StatsSummaryResponse(
                totalAlerts,
                alertsThisMonth,
                contactCount,
                lastAlert,
                byCategory,
                byStatus,
                last30Days);
        cache.put(cacheKey, new CachedStats(summary, now));
        return summary;
    }
}
