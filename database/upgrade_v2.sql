-- Beacon V2 Database Upgrade Script (run once against an existing V1 `beacon` database)

USE beacon;

-- 1. New audit_log table for alert lifecycle tracking
CREATE TABLE IF NOT EXISTS audit_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  alert_id INT NOT NULL,
  user_id INT NOT NULL,
  action VARCHAR(30) NOT NULL,
  old_status VARCHAR(15) NULL,
  new_status VARCHAR(15) NULL,
  details VARCHAR(200) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_alert_created (alert_id, created_at),
  CONSTRAINT fk_audit_alert FOREIGN KEY (alert_id) REFERENCES alerts(id) ON DELETE CASCADE,
  CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 2. Data integrity CHECK constraints on alerts and contacts
ALTER TABLE alerts
  ADD CONSTRAINT chk_alerts_category
    CHECK (category IN ('MEDICAL', 'FIRE', 'ACCIDENT', 'HARASSMENT', 'NATURAL_DISASTER', 'THEFT', 'OTHER')),
  ADD CONSTRAINT chk_alerts_status
    CHECK (status IN ('CREATED', 'SENT', 'RESOLVED', 'CANCELLED')),
  ADD CONSTRAINT chk_alerts_priority
    CHECK (priority BETWEEN 1 AND 4);

ALTER TABLE contacts
  ADD CONSTRAINT chk_contacts_phone
    CHECK (REGEXP_LIKE(phone, '^[6-9][0-9]{9}$'));

-- 3. Composite index used by the 2-minute duplicate alert lookup (findLatestByUserIdAndCategory)
CREATE INDEX idx_alerts_user_cat_created ON alerts (user_id, category, created_at);
