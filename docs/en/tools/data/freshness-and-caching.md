# Freshness, caching & real time

ZENKUU combines three layers of caching and streaming to balance low latency, reliability, and upstream API quota safety.

## Three-tier architecture

1. **Real-time WebSocket** — On crypto asset pages listed on Binance, the headline price streams live without reloading.
2. **Shared server LRU cache (180s TTL)** — Rankings, global stats, and histories are cached server-side with in-flight request deduplication across routes.
3. **Stale-While-Revalidate safety net** — If an upstream provider slows down or experiences an outage, ZENKUU serves the last valid cached reading (up to 6 hours) rather than failing, and refreshes in the background once upstream recovers.

## Background tab awareness

The homepage and asset pages automatically refresh every three minutes while active, and pause background polling when the browser tab is hidden to conserve bandwidth and battery.
