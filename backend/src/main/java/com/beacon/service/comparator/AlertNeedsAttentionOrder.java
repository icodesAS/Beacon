package com.beacon.service.comparator;

import com.beacon.model.Alert;
import java.time.Instant;
import java.util.Comparator;

/**
 * Orders open (SENT) alerts for the Needs Attention queue:
 * highest priority first (1 = most urgent), then oldest waiting first, then id ascending.
 */
public class AlertNeedsAttentionOrder implements Comparator<Alert> {

    @Override
    public int compare(Alert a, Alert b) {
        int priorityCmp = Integer.compare(a.getPriority(), b.getPriority());
        if (priorityCmp != 0) {
            return priorityCmp;
        }
        Instant left = a.getCreatedAt();
        Instant right = b.getCreatedAt();
        if (left != null && right != null) {
            int dateCmp = left.compareTo(right);
            if (dateCmp != 0) {
                return dateCmp;
            }
        } else if (left == null && right != null) {
            return 1;
        } else if (left != null) {
            return -1;
        }
        int leftId = a.getId() != null ? a.getId() : 0;
        int rightId = b.getId() != null ? b.getId() : 0;
        return Integer.compare(leftId, rightId);
    }
}
