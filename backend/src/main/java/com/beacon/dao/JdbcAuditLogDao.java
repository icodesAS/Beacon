package com.beacon.dao;

import com.beacon.model.AuditEntry;
import com.beacon.util.DatabaseConnection;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Timestamp;
import java.sql.Types;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Repository;

/**
 * Plain JDBC implementation of AuditLogDao using PreparedStatement and try-with-resources.
 */
@Repository
public class JdbcAuditLogDao implements AuditLogDao {

    private static final String SQL_INSERT =
            "INSERT INTO audit_log (alert_id, user_id, action, old_status, new_status, details) "
                    + "VALUES (?, ?, ?, ?, ?, ?)";
    private static final String SQL_FIND_BY_ALERT_AND_USER =
            "SELECT id, alert_id, user_id, action, old_status, new_status, details, created_at "
                    + "FROM audit_log WHERE alert_id = ? AND user_id = ? ORDER BY created_at ASC, id ASC";

    private final DatabaseConnection databaseConnection;

    public JdbcAuditLogDao(DatabaseConnection databaseConnection) {
        this.databaseConnection = databaseConnection;
    }

    @Override
    public AuditEntry insert(AuditEntry entry) {
        try (Connection conn = databaseConnection.getConnection();
                PreparedStatement stmt = conn.prepareStatement(SQL_INSERT, Statement.RETURN_GENERATED_KEYS)) {
            stmt.setInt(1, entry.getAlertId());
            stmt.setInt(2, entry.getUserId());
            stmt.setString(3, entry.getAction());
            setNullableString(stmt, 4, entry.getOldStatus());
            setNullableString(stmt, 5, entry.getNewStatus());
            setNullableString(stmt, 6, entry.getDetails());
            stmt.executeUpdate();

            try (ResultSet keys = stmt.getGeneratedKeys()) {
                if (keys.next()) {
                    entry.setId(keys.getInt(1));
                }
            }
            return entry;
        } catch (SQLException ex) {
            throw new IllegalStateException("Failed to insert audit log entry", ex);
        }
    }

    @Override
    public List<AuditEntry> findByAlertIdAndUserId(int alertId, int userId) {
        List<AuditEntry> entries = new ArrayList<>();
        try (Connection conn = databaseConnection.getConnection();
                PreparedStatement stmt = conn.prepareStatement(SQL_FIND_BY_ALERT_AND_USER)) {
            stmt.setInt(1, alertId);
            stmt.setInt(2, userId);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    entries.add(mapRow(rs));
                }
            }
            return entries;
        } catch (SQLException ex) {
            throw new IllegalStateException("Failed to load audit log entries", ex);
        }
    }

    private void setNullableString(PreparedStatement stmt, int index, String value) throws SQLException {
        if (value == null) {
            stmt.setNull(index, Types.VARCHAR);
        } else {
            stmt.setString(index, value);
        }
    }

    private AuditEntry mapRow(ResultSet rs) throws SQLException {
        AuditEntry entry = new AuditEntry();
        entry.setId(rs.getInt("id"));
        entry.setAlertId(rs.getInt("alert_id"));
        entry.setUserId(rs.getInt("user_id"));
        entry.setAction(rs.getString("action"));
        entry.setOldStatus(rs.getString("old_status"));
        entry.setNewStatus(rs.getString("new_status"));
        entry.setDetails(rs.getString("details"));
        Timestamp createdAt = rs.getTimestamp("created_at");
        if (createdAt != null) {
            entry.setCreatedAt(createdAt.toInstant());
        }
        return entry;
    }
}
