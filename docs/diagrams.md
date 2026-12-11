# Beacon — Architecture & Flow Diagrams

This document illustrates Beacon's object-oriented class design, relational database schema, and end-to-end SOS dispatch flow.

## 1. Class Diagram

```mermaid
classDiagram
    class BaseEntity {
        <<abstract>>
        -Integer id
        -Instant createdAt
        +getId() Integer
        +setId(Integer) void
        +getCreatedAt() Instant
        +setCreatedAt(Instant) void
    }

    class User {
        -String fullName
        -String email
        -String passwordHash
    }

    class EmergencyContact {
        -int userId
        -String name
        -String phone
        -Relation relation
    }

    class Alert {
        -int userId
        -EmergencyCategory category
        -int priority
        -String message
        -String locationText
        -AlertStatus status
        -Instant updatedAt
        -List~AlertRecipient~ recipients
    }

    class AlertRecipient {
        -Integer id
        -int alertId
        -String contactName
        -String contactPhone
        -Relation contactRelation
        -Instant notifiedAt
    }

    class EmergencyCategory {
        <<enumeration>>
        MEDICAL(1)
        FIRE(1)
        ACCIDENT(2)
        HARASSMENT(2)
        NATURAL_DISASTER(2)
        THEFT(3)
        OTHER(4)
        +getPriority() int
        +getLabel() String
    }

    class AlertStatus {
        <<enumeration>>
        CREATED
        SENT
        RESOLVED
        CANCELLED
        +canChangeTo(AlertStatus next) boolean
    }

    class Relation {
        <<enumeration>>
        PARENT
        SIBLING
        FRIEND
        NEIGHBOR
        DOCTOR
        OTHER
        +getLabel() String
    }

    class AlertSender {
        <<interface>>
        +send(Alert alert, List~EmergencyContact~ contacts) List~AlertRecipient~
    }

    class SimulatedAlertSender {
        +send(Alert alert, List~EmergencyContact~ contacts) List~AlertRecipient~
    }

    class LoggingAlertSender {
        -AlertSender delegate
        +send(Alert alert, List~EmergencyContact~ contacts) List~AlertRecipient~
    }

    class UserDao {
        <<interface>>
        +findByEmail(String email) Optional~User~
        +findById(int id) Optional~User~
        +create(User user) User
    }

    class ContactDao {
        <<interface>>
        +findAllByUserId(int userId) List~EmergencyContact~
        +findByIdAndUserId(int id, int userId) Optional~EmergencyContact~
        +create(EmergencyContact contact) EmergencyContact
        +update(EmergencyContact contact) EmergencyContact
        +deleteByIdAndUserId(int id, int userId) boolean
    }

    class AlertDao {
        <<interface>>
        +insert(Connection conn, Alert alert) Alert
        +insertRecipients(Connection conn, int alertId, List~AlertRecipient~ recipients) void
        +updateStatus(Connection conn, int alertId, int userId, AlertStatus status) void
        +findLatestByUserIdAndCategory(int userId, EmergencyCategory category) Optional~Alert~
        +findByIdAndUserId(int id, int userId) Optional~Alert~
        +findAllByUserId(int userId) List~Alert~
        +findRecipientsByAlertIds(int userId, List~Integer~ alertIds) Map
    }

    class AuditEntry {
        -int alertId
        -int userId
        -String action
        -String oldStatus
        -String newStatus
        -String details
    }

    class AuditLogDao {
        <<interface>>
        +insert(AuditEntry entry) AuditEntry
        +findByAlertIdAndUserId(int alertId, int userId) List~AuditEntry~
    }

    class AlertEvent {
        <<record>>
        +Type type
        +int alertId
        +int userId
        +AlertStatus oldStatus
        +AlertStatus newStatus
        +String details
        +Instant occurredAt
    }

    class AlertEventListener {
        <<interface>>
        +onAlertEvent(AlertEvent event) void
    }

    class AlertEventPublisher {
        -List~AlertEventListener~ listeners
        +publish(AlertEvent event) void
    }

    class AuditLogListener {
        -AuditLogDao auditLogDao
        +onAlertEvent(AlertEvent event) void
    }

    class StatsCacheInvalidator {
        -StatsService statsService
        +onAlertEvent(AlertEvent event) void
    }

    class LruCache~K,V~ {
        -int maxCapacity
        +get(K key) V
        +put(K key, V value) void
        +removeIf(Predicate~K~ filter) void
    }

    class AlertSortOption {
        <<enumeration>>
        NEWEST
        OLDEST
        PRIORITY
        +getComparator() Comparator~Alert~
        +fromString(String value) AlertSortOption
    }

    class AlertNeedsAttentionOrder {
        +compare(Alert a, Alert b) int
    }

    class AuthService {
        -UserDao userDao
        -PasswordHasher passwordHasher
        +register(RegisterRequest) UserResponse
        +login(LoginRequest) UserResponse
        +getCurrentUser(int userId) UserResponse
    }

    class ContactService {
        -ContactDao contactDao
        +listContacts(int userId, String query) List~ContactResponse~
        +createContact(int userId, ContactRequest) ContactResponse
        +updateContact(int userId, int contactId, ContactRequest) ContactResponse
        +deleteContact(int userId, int contactId) void
    }

    class AlertService {
        -AlertDao alertDao
        -ContactDao contactDao
        -AlertSender alertSender
        -DatabaseConnection databaseConnection
        -AuditLogDao auditLogDao
        -AlertEventPublisher alertEventPublisher
        +createAlert(int userId, CreateAlertRequest) Alert
        +getNeedsAttention(int userId, int limit) List~Alert~
        +getAlertActivity(int userId, int alertId) List~AuditEntry~
        +exportAlertsCsv(...) String
        +listAlerts(...) PagedAlertsResponse
        +getAlert(int userId, int alertId) Alert
        +updateAlertStatus(int userId, int alertId, String) Alert
    }

    class StatsService {
        -AlertDao alertDao
        -ContactDao contactDao
        -Clock clock
        -LruCache cache
        +getSummary(int userId, ZoneId zone) StatsSummaryResponse
        +invalidateUser(int userId) void
    }

    class AlertByNewestFirst {
        +compare(Alert a, Alert b) int
    }

    class AlertByOldestFirst {
        +compare(Alert a, Alert b) int
    }

    class AlertByPriority {
        +compare(Alert a, Alert b) int
    }

    BaseEntity <|-- User
    BaseEntity <|-- EmergencyContact
    BaseEntity <|-- Alert
    BaseEntity <|-- AuditEntry

    Alert "1" *-- "many" AlertRecipient
    EmergencyContact --> Relation
    Alert --> EmergencyCategory
    Alert --> AlertStatus
    AlertRecipient --> Relation

    AlertSender <|.. SimulatedAlertSender
    AlertSender <|.. LoggingAlertSender
    LoggingAlertSender o-- AlertSender : delegates

    AlertEventListener <|.. AuditLogListener
    AlertEventListener <|.. StatsCacheInvalidator
    AlertEventPublisher o-- AlertEventListener : notifies
    AlertEventPublisher ..> AlertEvent : publishes
    AuditLogListener --> AuditLogDao
    StatsCacheInvalidator --> StatsService

    AuthService --> UserDao
    ContactService --> ContactDao
    AlertService --> AlertDao
    AlertService --> ContactDao
    AlertService --> AlertSender
    AlertService --> AuditLogDao
    AlertService --> AlertEventPublisher
    StatsService --> AlertDao
    StatsService --> ContactDao
    StatsService *-- LruCache

    AlertService ..> AlertSortOption : uses
    AlertService ..> AlertNeedsAttentionOrder : uses
    AlertSortOption ..> AlertByNewestFirst
    AlertSortOption ..> AlertByOldestFirst
    AlertSortOption ..> AlertByPriority
    StatsService ..> AlertByNewestFirst : uses
```

## 2. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    users ||--o{ contacts : "has"
    users ||--o{ alerts : "triggers"
    users ||--o{ audit_log : "owns"
    alerts ||--o{ alert_recipients : "notifies"
    alerts ||--o{ audit_log : "records"

    users {
        INT id PK "AUTO_INCREMENT"
        VARCHAR(50) full_name "NOT NULL"
        VARCHAR(100) email UK "NOT NULL, UNIQUE"
        VARCHAR(100) password_hash "NOT NULL"
        TIMESTAMP created_at "DEFAULT CURRENT_TIMESTAMP"
    }

    contacts {
        INT id PK "AUTO_INCREMENT"
        INT user_id FK "NOT NULL, ON DELETE CASCADE"
        VARCHAR(50) name "NOT NULL"
        CHAR(10) phone "NOT NULL, UQ(user_id, phone), CHECK REGEXP"
        VARCHAR(20) relation "NOT NULL"
        TIMESTAMP created_at "DEFAULT CURRENT_TIMESTAMP"
    }

    alerts {
        INT id PK "AUTO_INCREMENT"
        INT user_id FK "NOT NULL, ON DELETE CASCADE"
        VARCHAR(30) category "NOT NULL, CHECK 7 values"
        TINYINT priority "NOT NULL, CHECK 1..4"
        VARCHAR(300) message "NOT NULL"
        VARCHAR(100) location_text "NULLABLE"
        VARCHAR(15) status "NOT NULL, CHECK 4 values"
        TIMESTAMP created_at "DEFAULT CURRENT_TIMESTAMP"
        TIMESTAMP updated_at "ON UPDATE CURRENT_TIMESTAMP"
    }

    alert_recipients {
        INT id PK "AUTO_INCREMENT"
        INT alert_id FK "NOT NULL, ON DELETE CASCADE"
        VARCHAR(50) contact_name "NOT NULL"
        CHAR(10) contact_phone "NOT NULL"
        VARCHAR(20) contact_relation "NOT NULL"
        TIMESTAMP notified_at "DEFAULT CURRENT_TIMESTAMP"
    }

    audit_log {
        INT id PK "AUTO_INCREMENT"
        INT alert_id FK "NOT NULL, ON DELETE CASCADE"
        INT user_id FK "NOT NULL, ON DELETE CASCADE"
        VARCHAR(30) action "NOT NULL"
        VARCHAR(15) old_status "NULLABLE"
        VARCHAR(15) new_status "NULLABLE"
        VARCHAR(200) details "NULLABLE"
        TIMESTAMP created_at "DEFAULT CURRENT_TIMESTAMP"
    }
```

## 3. SOS Dispatch Flow Diagram

```mermaid
flowchart TD
    A["1. Select Emergency Category"] --> B["2. Enter Message & Optional Templates"]
    B --> C["3. Review Alert & Recipients"]
    C --> D["4. 10-Second Countdown Overlay"]

    D -->|Cancel button or Escape key| E["Aborted — Nothing Saved or Sent"]
    D -->|Countdown reaches 0| F["POST /api/alerts"]

    F --> G{"Duplicate check: same category in last 2m?"}
    G -->|Yes & force = false| H["409 Conflict: Show Duplicate Warning Dialog"]
    H -->|Go back| C
    H -->|Send anyway| I["POST /api/alerts (force = true)"]
    G -->|No| J["Begin JDBC Transaction (autoCommit = false)"]
    I --> J

    J --> K["Insert alert row (status = CREATED)"]
    K --> L["AlertSender.send(alert, contacts)"]
    L --> M["Insert alert_recipients batch"]
    M --> N["Update alert status = SENT"]
    N --> O{"Any SQL or dispatch error?"}
    O -->|No| P["conn.commit()"]
    O -->|Yes| Q["conn.rollback() — Nothing Saved"]
    P --> R["5. Success Screen (Notified Contacts List)"]
```
