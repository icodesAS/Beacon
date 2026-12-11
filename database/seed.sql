-- Beacon V2 Seed Data (safely re-runnable)
-- Demo account: demo@beacon.local / Demo1234

USE beacon;
SET time_zone = '+00:00';

-- Remove existing demo user (cascades to contacts, alerts, alert_recipients, audit_log)
DELETE FROM users WHERE email = 'demo@beacon.local';

-- Password hash is BCrypt for "Demo1234"
INSERT INTO users (full_name, email, password_hash)
VALUES ('Aarav Sharma', 'demo@beacon.local', '$2a$10$w1Hg8djMuwM9K2ajpsXuOOYIMrZjl7gvtCs14X9UsEjNYHIt3wVLa');

SET @demo_user_id = LAST_INSERT_ID();

-- 6 realistic Indian emergency contacts
INSERT INTO contacts (user_id, name, phone, relation) VALUES
  (@demo_user_id, 'Priya Sharma', '9876543210', 'PARENT'),
  (@demo_user_id, 'Kabir Sharma', '9811223344', 'SIBLING'),
  (@demo_user_id, 'Rohan Verma', '9823456789', 'FRIEND'),
  (@demo_user_id, 'Meenakshi Iyer', '7890123456', 'NEIGHBOR'),
  (@demo_user_id, 'Dr. Meera Nair', '9765432109', 'DOCTOR'),
  (@demo_user_id, 'Vikram Joshi', '6789012345', 'OTHER');

-- 36 alerts spanning the last 45 days:
-- Mix: MEDICAL=8, OTHER=8, ACCIDENT=6, THEFT=5, HARASSMENT=4, FIRE=3, NATURAL_DISASTER=2
-- Statuses: 3 recent SENT (P1, P2, P3), 6 CANCELLED, 27 RESOLVED
INSERT INTO alerts (user_id, category, priority, message, location_text, status, created_at, updated_at) VALUES
  -- 3 recent open (SENT) alerts for "Needs attention" (P1, P2, P3)
  (@demo_user_id, 'MEDICAL', 1, 'Severe dizziness and trouble breathing. Please send medical help to my location.', 'Hostel Block B, Room 204', 'SENT', DATE_SUB(NOW(), INTERVAL 2 HOUR), DATE_SUB(NOW(), INTERVAL 2 HOUR)),
  (@demo_user_id, 'ACCIDENT', 2, 'I have been in a road accident and need help right away. Please call me.', 'MG Road Metro Pillar 14', 'SENT', DATE_SUB(NOW(), INTERVAL 5 HOUR), DATE_SUB(NOW(), INTERVAL 5 HOUR)),
  (@demo_user_id, 'THEFT', 3, 'My bag and phone charger were snatched near the bus stand. Please check on me.', 'Indiranagar Bus Stop', 'SENT', DATE_SUB(NOW(), INTERVAL 9 HOUR), DATE_SUB(NOW(), INTERVAL 9 HOUR)),

  -- Remaining 33 closed alerts (27 RESOLVED, 6 CANCELLED) across last 45 days
  -- Medical (7 more -> total 8)
  (@demo_user_id, 'MEDICAL', 1, 'Medical emergency! High fever and fainting spell in lab. Please come immediately.', 'Academic Block C, Lab 2', 'RESOLVED', DATE_SUB(NOW(), INTERVAL 2 DAY), DATE_SUB(NOW(), INTERVAL 2 DAY)),
  (@demo_user_id, 'MEDICAL', 1, 'Someone with me is injured and needs immediate medical attention.', 'Basketball Court', 'RESOLVED', DATE_SUB(NOW(), INTERVAL 6 DAY), DATE_SUB(NOW(), INTERVAL 6 DAY)),
  (@demo_user_id, 'MEDICAL', 1, 'Allergic reaction after lunch. Heading to campus clinic, please call me.', 'Main Canteen', 'RESOLVED', DATE_SUB(NOW(), INTERVAL 11 DAY), DATE_SUB(NOW(), INTERVAL 11 DAY)),
  (@demo_user_id, 'MEDICAL', 1, 'Chest tightness after stairs. Resting near reception, need someone to check in.', 'Library Ground Floor', 'CANCELLED', DATE_SUB(NOW(), INTERVAL 15 DAY), DATE_SUB(NOW(), INTERVAL 15 DAY)),
  (@demo_user_id, 'MEDICAL', 1, 'Friend twisted ankle badly during practice. Need transport to clinic.', 'Sports Complex', 'RESOLVED', DATE_SUB(NOW(), INTERVAL 21 DAY), DATE_SUB(NOW(), INTERVAL 21 DAY)),
  (@demo_user_id, 'MEDICAL', 1, 'Severe migraine and blurred vision. Please call me or come help.', 'Hostel Block B, Room 204', 'RESOLVED', DATE_SUB(NOW(), INTERVAL 29 DAY), DATE_SUB(NOW(), INTERVAL 29 DAY)),
  (@demo_user_id, 'MEDICAL', 1, 'Sudden dehydration and dizziness near main gate. Need assistance.', 'Campus Main Gate', 'RESOLVED', DATE_SUB(NOW(), INTERVAL 38 DAY), DATE_SUB(NOW(), INTERVAL 38 DAY)),

  -- Fire (3 total)
  (@demo_user_id, 'FIRE', 1, 'Heavy smoke from electrical panel on second floor. Evacuating now.', 'Engineering Block A', 'RESOLVED', DATE_SUB(NOW(), INTERVAL 3 DAY), DATE_SUB(NOW(), INTERVAL 3 DAY)),
  (@demo_user_id, 'FIRE', 1, 'Gas leak smell detected in hostel pantry. Moving outside to safety.', 'Hostel Mess Area', 'RESOLVED', DATE_SUB(NOW(), INTERVAL 14 DAY), DATE_SUB(NOW(), INTERVAL 14 DAY)),
  (@demo_user_id, 'FIRE', 1, 'False smoke alarm near generator room, checking with security.', 'Parking Lot East', 'CANCELLED', DATE_SUB(NOW(), INTERVAL 32 DAY), DATE_SUB(NOW(), INTERVAL 32 DAY)),

  -- Accident (5 more -> total 6)
  (@demo_user_id, 'ACCIDENT', 2, 'Two-wheeler skid on wet road near crossing. Minor scrape, need pickup.', 'Koramangala 4th Block', 'RESOLVED', DATE_SUB(NOW(), INTERVAL 4 DAY), DATE_SUB(NOW(), INTERVAL 4 DAY)),
  (@demo_user_id, 'ACCIDENT', 2, 'Bicycle collision outside south gate. Safe but need help with bike.', 'South Campus Gate', 'RESOLVED', DATE_SUB(NOW(), INTERVAL 9 DAY), DATE_SUB(NOW(), INTERVAL 9 DAY)),
  (@demo_user_id, 'ACCIDENT', 2, 'Minor cab fender bender on the way to station. Waiting for driver.', 'Outer Ring Road', 'RESOLVED', DATE_SUB(NOW(), INTERVAL 18 DAY), DATE_SUB(NOW(), INTERVAL 18 DAY)),
  (@demo_user_id, 'ACCIDENT', 2, 'Slipped on wet stairs in rain, knee hurt. Please call me.', 'Admin Block Stairs', 'RESOLVED', DATE_SUB(NOW(), INTERVAL 25 DAY), DATE_SUB(NOW(), INTERVAL 25 DAY)),
  (@demo_user_id, 'ACCIDENT', 2, 'Pressed SOS after sudden braking in auto; everyone is unhurt.', 'Brigade Road', 'CANCELLED', DATE_SUB(NOW(), INTERVAL 40 DAY), DATE_SUB(NOW(), INTERVAL 40 DAY)),

  -- Harassment (4 total)
  (@demo_user_id, 'HARASSMENT', 2, 'I feel unsafe and am being followed on the walk back. Stay on the line.', 'Station Footpath', 'RESOLVED', DATE_SUB(NOW(), INTERVAL 5 DAY), DATE_SUB(NOW(), INTERVAL 5 DAY)),
  (@demo_user_id, 'HARASSMENT', 2, 'Someone lingering outside hostel gate acting aggressively. Security alerted.', 'Hostel Gate 2', 'RESOLVED', DATE_SUB(NOW(), INTERVAL 12 DAY), DATE_SUB(NOW(), INTERVAL 12 DAY)),
  (@demo_user_id, 'HARASSMENT', 2, 'Unsafe cab route deviation. Sharing live check-in, please call right now.', 'Domlur Flyover', 'RESOLVED', DATE_SUB(NOW(), INTERVAL 23 DAY), DATE_SUB(NOW(), INTERVAL 23 DAY)),
  (@demo_user_id, 'HARASSMENT', 2, 'Thought someone was following me in lane; turned out to be neighbor.', '5th Cross Lane', 'CANCELLED', DATE_SUB(NOW(), INTERVAL 36 DAY), DATE_SUB(NOW(), INTERVAL 36 DAY)),

  -- Natural Disaster (2 total)
  (@demo_user_id, 'NATURAL_DISASTER', 2, 'Severe waterlogging and power cut on ground floor. Moving upstairs.', 'Hostel Block B', 'RESOLVED', DATE_SUB(NOW(), INTERVAL 7 DAY), DATE_SUB(NOW(), INTERVAL 7 DAY)),
  (@demo_user_id, 'NATURAL_DISASTER', 2, 'Heavy storm and fallen tree blocking main road. Stranded temporarily.', 'Residency Road', 'RESOLVED', DATE_SUB(NOW(), INTERVAL 34 DAY), DATE_SUB(NOW(), INTERVAL 34 DAY)),

  -- Theft (4 more -> total 5)
  (@demo_user_id, 'THEFT', 3, 'Suspicious intrusion attempt near cycle stand lock. Guard is checking.', 'Hostel Cycle Stand', 'RESOLVED', DATE_SUB(NOW(), INTERVAL 8 DAY), DATE_SUB(NOW(), INTERVAL 8 DAY)),
  (@demo_user_id, 'THEFT', 3, 'Wallet missing after crowded metro ride. Blocking cards, please call.', 'Majestic Metro', 'RESOLVED', DATE_SUB(NOW(), INTERVAL 16 DAY), DATE_SUB(NOW(), INTERVAL 16 DAY)),
  (@demo_user_id, 'THEFT', 3, 'Hostel locker tampered with while away. Reporting to warden now.', 'Block B Floor 2', 'RESOLVED', DATE_SUB(NOW(), INTERVAL 27 DAY), DATE_SUB(NOW(), INTERVAL 27 DAY)),
  (@demo_user_id, 'THEFT', 3, 'Thought laptop bag was stolen; security found it in seminar hall.', 'Seminar Hall 1', 'CANCELLED', DATE_SUB(NOW(), INTERVAL 42 DAY), DATE_SUB(NOW(), INTERVAL 42 DAY)),

  -- Other (8 total)
  (@demo_user_id, 'OTHER', 4, 'Stranded after last bus left and phone battery is at 5 percent.', 'Silk Board Junction', 'RESOLVED', DATE_SUB(NOW(), INTERVAL 1 DAY), DATE_SUB(NOW(), INTERVAL 1 DAY)),
  (@demo_user_id, 'OTHER', 4, 'Locked out of hostel room late night; waiting near warden office.', 'Hostel Block B', 'RESOLVED', DATE_SUB(NOW(), INTERVAL 10 DAY), DATE_SUB(NOW(), INTERVAL 10 DAY)),
  (@demo_user_id, 'OTHER', 4, 'Elevator stuck between 2nd and 3rd floor. Maintenance on the way.', 'Academic Block A', 'RESOLVED', DATE_SUB(NOW(), INTERVAL 13 DAY), DATE_SUB(NOW(), INTERVAL 13 DAY)),
  (@demo_user_id, 'OTHER', 4, 'Power outage and dark stairwell; please stay on call while I exit.', 'Parking Basement', 'RESOLVED', DATE_SUB(NOW(), INTERVAL 19 DAY), DATE_SUB(NOW(), INTERVAL 19 DAY)),
  (@demo_user_id, 'OTHER', 4, 'Urgent emergency — I need help right now. Please call me back.', 'Railway Station Gate 3', 'RESOLVED', DATE_SUB(NOW(), INTERVAL 24 DAY), DATE_SUB(NOW(), INTERVAL 24 DAY)),
  (@demo_user_id, 'OTHER', 4, 'Stranded in heavy rain without transport. Need someone to pick me up.', 'City Center Mall', 'RESOLVED', DATE_SUB(NOW(), INTERVAL 31 DAY), DATE_SUB(NOW(), INTERVAL 31 DAY)),
  (@demo_user_id, 'OTHER', 4, 'Accidental pocket trigger while testing shortcut.', NULL, 'CANCELLED', DATE_SUB(NOW(), INTERVAL 39 DAY), DATE_SUB(NOW(), INTERVAL 39 DAY)),
  (@demo_user_id, 'OTHER', 4, 'Late night project lab return, escort needed to hostel gate.', 'CSE Research Lab', 'RESOLVED', DATE_SUB(NOW(), INTERVAL 44 DAY), DATE_SUB(NOW(), INTERVAL 44 DAY));

-- Snapshot all 6 contacts into alert_recipients for every demo alert
INSERT INTO alert_recipients (alert_id, contact_name, contact_phone, contact_relation, notified_at)
SELECT a.id, c.name, c.phone, c.relation, a.created_at
FROM alerts a
JOIN contacts c ON c.user_id = a.user_id
WHERE a.user_id = @demo_user_id;

-- Audit log: ALERT_CREATED for every demo alert
INSERT INTO audit_log (alert_id, user_id, action, old_status, new_status, details, created_at)
SELECT a.id, a.user_id, 'ALERT_CREATED', NULL, 'SENT', 'Notified 6 contacts (simulated)', a.created_at
FROM alerts a
WHERE a.user_id = @demo_user_id;

-- Audit log: STATUS_CHANGED for every closed alert (RESOLVED or CANCELLED)
INSERT INTO audit_log (alert_id, user_id, action, old_status, new_status, details, created_at)
SELECT
  a.id,
  a.user_id,
  'STATUS_CHANGED',
  'SENT',
  a.status,
  IF(a.status = 'RESOLVED', 'Marked as resolved', 'Marked as false alarm'),
  DATE_ADD(a.created_at, INTERVAL 15 MINUTE)
FROM alerts a
WHERE a.user_id = @demo_user_id
  AND a.status IN ('RESOLVED', 'CANCELLED');
