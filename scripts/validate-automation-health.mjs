import assert from "node:assert/strict";
import { assessDataFreshness, countFreshOverrides, countStaleOverrides } from "../lib/automation-health.ts";

const now = new Date("2026-12-18T14:03:00.000Z");
assert.equal(assessDataFreshness("2026-12-18", now).status, "fresh", "today's date-only snapshot stays fresh all day");
assert.equal(assessDataFreshness("2026-12-17", now).status, "stale", "yesterday's snapshot is stale");
assert.equal(assessDataFreshness("2026-12-15", now).status, "outdated", "older date-only snapshots are outdated");
assert.equal(assessDataFreshness("not-a-date", now).status, "unknown", "invalid timestamps are unknown");
assert.equal(assessDataFreshness("2026-12-18T07:00:00.000Z", now).status, "fresh", "recent timestamp is fresh");
assert.equal(assessDataFreshness("2026-12-18T00:00:00.000Z", now).status, "stale", "timestamp older than eight hours is stale");
assert.equal(countStaleOverrides({ a: { stale: true }, b: { stale: false, refreshedThisCycle: true, confidence: "high", evidenceCount: 2, lastVerified: "2026-12-17" }, c: {} }, now), 2);
assert.equal(countFreshOverrides({ a: { stale: true }, b: { stale: false, refreshedThisCycle: true, confidence: "high", evidenceCount: 2, lastVerified: "2026-12-17" }, c: {} }, now), 1);
assert.equal(countFreshOverrides({ a: { stale: false, refreshedThisCycle: false, confidence: "high", evidenceCount: 2, lastVerified: "2026-12-17" } }, now), 0);
console.log("validate-automation-health: OK — freshness and stale-override regression tests passed.");
