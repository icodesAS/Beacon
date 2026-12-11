package com.beacon.util;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.function.Predicate;

/**
 * Simple thread-safe LRU cache backed by LinkedHashMap with accessOrder = true.
 * Used to cache per-user dashboard stats without pulling in external caching libraries.
 */
public class LruCache<K, V> {

    private final Map<K, V> entries;

    public LruCache(int maxCapacity) {
        if (maxCapacity <= 0) {
            throw new IllegalArgumentException("maxCapacity must be positive");
        }
        this.entries = new LinkedHashMap<>(16, 0.75f, true) {
            @Override
            protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
                return size() > maxCapacity;
            }
        };
    }

    public synchronized V get(K key) {
        return entries.get(key);
    }

    public synchronized void put(K key, V value) {
        entries.put(key, value);
    }

    public synchronized void removeIf(Predicate<K> keyFilter) {
        entries.keySet().removeIf(keyFilter);
    }

    public synchronized int size() {
        return entries.size();
    }

    public synchronized void clear() {
        entries.clear();
    }
}
