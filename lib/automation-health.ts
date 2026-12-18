export type FreshnessStatus = "fresh" | "stale" | "outdated" | "unknown";

export function assessDataFreshness(value: string | null | undefined, now = new Date()) {
  if (!value) return { status: "unknown" as FreshnessStatus, ageHours: null as number | null };
  const parsed = new Date(value).getTime();
  if (!Number.isFinite(parsed)) return { status: "unknown" as FreshnessStatus, ageHours: null as number | null };

  const ageHours = Math.max(0, (now.getTime() - parsed) / 3_600_000);
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  let status: FreshnessStatus;
  if (dateOnly) {
    const snapshotDay = value;
    const today = now.toISOString().slice(0, 10);
    const yesterday = new Date(now.getTime() - 86_400_000).toISOString().slice(0, 10);
    status = snapshotDay === today ? "fresh" : snapshotDay === yesterday ? "stale" : "outdated";
  } else {
    status = ageHours <= 8 ? "fresh" : ageHours <= 24 ? "stale" : "outdated";
  }
  return { status, ageHours: Math.round(ageHours * 10) / 10 };
}

type OverrideFreshness = {
  stale?: boolean;
  refreshedThisCycle?: boolean;
  confidence?: "medium" | "high";
  evidenceCount?: number;
  lastVerified?: string;
};

export function isFreshExamOverride(record: OverrideFreshness, now = new Date()) {
  if (record.stale === true || record.refreshedThisCycle === false || record.confidence !== "high" || (record.evidenceCount || 0) < 2 || !record.lastVerified) return false;
  const verified = Date.parse(record.lastVerified + "T23:59:59Z");
  return Number.isFinite(verified) && now.getTime() - verified <= 14 * 86_400_000;
}

export function countFreshOverrides(records: Record<string, OverrideFreshness>, now = new Date()) {
  return Object.values(records).filter((record) => isFreshExamOverride(record, now)).length;
}

export function countStaleOverrides(records: Record<string, OverrideFreshness>, now = new Date()) {
  return Object.values(records).filter((record) => !isFreshExamOverride(record, now)).length;
}
