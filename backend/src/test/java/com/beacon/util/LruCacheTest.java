package com.beacon.util;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import org.junit.jupiter.api.Test;

class LruCacheTest {

    @Test
    void evictsLeastRecentlyUsedEntryAfterAccessRefresh() {
        LruCache<String, Integer> cache = new LruCache<>(2);
        cache.put("a", 1);
        cache.put("b", 2);

        // Accessing "a" makes "b" the least recently used key
        assertEquals(1, cache.get("a"));

        cache.put("c", 3);

        assertEquals(2, cache.size());
        assertEquals(1, cache.get("a"));
        assertNull(cache.get("b"));
        assertEquals(3, cache.get("c"));
    }

    @Test
    void removeIfAndClearRemoveMatchingEntries() {
        LruCache<String, String> cache = new LruCache<>(5);
        cache.put("7:UTC", "v1");
        cache.put("7:Asia/Kolkata", "v2");
        cache.put("8:UTC", "v3");

        cache.removeIf(key -> key.startsWith("7:"));

        assertEquals(1, cache.size());
        assertNull(cache.get("7:UTC"));
        assertNull(cache.get("7:Asia/Kolkata"));
        assertEquals("v3", cache.get("8:UTC"));

        cache.clear();
        assertEquals(0, cache.size());
    }
}
