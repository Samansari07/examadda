export type FreshnessStatus = "fresh" | "stale" | "outdated" | "unknown";

export function assessDataFreshness(value: string | null | undefined, now = new Date()) {
  if (!value) return { status: "unknown" as FreshnessStatus, ageHours: null as number | null };
  const parsed = new Date(value).getTime();
  if (!Number.isFinite(parsed)) return { status: "unknown" as FreshnessStatus, ageHours: null as number | null };

  const ageHours = Math.max(0, (now.getTime() - parsed) / 3_600_000);
  // Generated snapshots often intentionally store a calendar date, not a timestamp.
  // Treat a snapshot dated today as fresh for the entire UTC day instead of
  // incorrectly making it stale eight hours after midnight.
  const dateOnly = /^\\d{4}-\\d{2}-\\d{2}$/.test(value);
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

export function countStaleOverrides(records: Record<string, { stale?: boolean }>) {
  return Object.values(records).filter((record) => record.stale === true).length;
}
