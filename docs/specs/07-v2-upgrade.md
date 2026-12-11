# 07. Beacon V2 Upgrade Notes

This document summarizes the V2 improvements over V1 and why each change was made, while preserving all core constraints (plain JDBC, `PreparedStatement` with `?`, `user_id` data isolation, BCrypt, zero new dependencies, and simulated-only SOS).

## 1. Bug & Validation Fixes (Step 1)
- **Consistent 400 errors on bad enum/query/JSON input:** `EmergencyCategory.fromString()`, `AlertStatus.fromString()`, and `Relation.fromString()` now throw `ValidationException` (`400 VALIDATION_FAILED`) instead of `IllegalArgumentException` (500). `GlobalExceptionHandler` explicitly handles `MethodArgumentTypeMismatchException`, `MissingServletRequestParameterException`, and `HttpMessageNotReadableException`.
- **Idempotent logout:** `/api/auth/logout` is excluded from `AuthInterceptor` so logging out with an expired or missing session returns `204 No Content`.
- **Duplicate check guard:** `AlertService.isRecentDuplicate()` checks `!elapsed.isNegative()` so future timestamps cannot permanently block SOS triggers.
- **Time-zone aware stats:** `GET /api/stats/summary?tz=` validates optional IANA time zones (defaulting to UTC) and injects `java.time.Clock` into `StatsService`. The frontend passes the browser's `Intl.DateTimeFormat().resolvedOptions().timeZone`.
- **UI & accessibility polish:** Added `"View alert"` link on `/sos` success, restored distinct chart colors (`HARASSMENT`, `NATURAL_DISASTER`), added error retry for Dashboard recent alerts, built a dependency-free `useFocusTrap` hook for dialogs and the SOS countdown overlay, added `"type": "module"` in `frontend/package.json`, and fixed `?search=` in `README.md`.

## 2. Database V2 (Step 2)
- **`audit_log` table:** Tracks `ALERT_CREATED` and `STATUS_CHANGED` events with cascading foreign keys to `alerts(id)` and `users(id)` plus `idx_audit_alert_created (alert_id, created_at)`.
- **Data integrity CHECK constraints:** Enforced allowed categories (`alerts.category`), statuses (`alerts.status`), priority range (`alerts.priority BETWEEN 1 AND 4`), and Indian 10-digit mobile pattern (`contacts.phone REGEXP '^[6-9][0-9]{9}$'`).
- **Query-backed index:** Added `idx_alerts_user_cat_created (user_id, category, created_at)` for duplicate-alert lookups.
- **Re-runnable seed data:** `database/seed.sql` resets `demo@beacon.local` safely via cascade delete and seeds 6 contacts, 36 rolling alerts across the past 45 days (including 3 open `SENT` alerts), 216 recipient snapshots, and 69 audit entries; `database/upgrade_v2.sql` upgrades existing V1 databases once.

## 3. Clean Java Patterns & Endpoints (Step 3)
- **Enum Strategy (`AlertSortOption`):** Holds sorting comparators cleanly and throws `ValidationException` (400) on unknown sort parameters.
- **Explicit Observer (`AlertEventPublisher`):** Dispatches `AlertEvent` after transaction commits to `AuditLogListener` and `StatsCacheInvalidator`, isolating listener failures via try/catch + logging.
- **Thread-safe LRU Cache (`LruCache<K, V>`):** Bounded `LinkedHashMap` (`accessOrder = true`, capacity 100, 60-second TTL) caching per-user/zone stats in `StatsService` and invalidated on alert changes.
- **Needs Attention Queue (`PriorityQueue`):** `GET /api/alerts/attention?limit=5` uses `AlertNeedsAttentionOrder` to surface the highest-priority oldest open `SENT` alerts (limit 1–10).
- **Activity Timeline (`activity`):** `GET /api/alerts/{id}` returns ordered `audit_log` entries while `GET /api/alerts` keeps `activity` empty to avoid extra list overhead.
- **CSV Export (`/api/alerts/export`):** Exports filtered alerts without pagination, loading recipients in a single `IN (?, ...)` query (`AlertDao.findRecipientsByAlertIds`), writing a UTF-8 BOM, escaping quotes, and prefixing formula characters (`=`, `+`, `-`, `@`) with `'`.

## 4. Frontend V2 Features (Step 4)
- **Dashboard Needs Attention Card:** Displays open `SENT` alerts with category icons, priority badges, wait duration (`"2h 10m"`), loading skeletons, error retry, and empty state (`"All clear. No open alerts."`).
- **History CSV Export:** `"Export CSV"` button uses a shared `apiDownload` helper with 401 session handling and success/error toasts.
- **Alert Details Activity Timeline:** Renders real `audit_log` activity with clean fallback for older alerts without audit rows.
