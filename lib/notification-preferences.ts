type FeedItem = { stage?: string; title?: string; category?: string };

export function preferenceForFeedItem(item: FeedItem): string {
  const stage = String(item.stage || "").toLowerCase();
  const title = String(item.title || "").toLowerCase();
  const text = stage + " " + title;
  if (/application open|application|last date|deadline|registration/.test(text)) return "application-deadlines";
  if (/admit card|hall ticket/.test(text)) return "admit-card";
  if (/answer key|response sheet/.test(text)) return "answer-key";
  if (/\bresult\b|merit list|score card|scorecard/.test(text)) return "result";
  if (/new job|vacancy|recruitment|job opening/.test(text)) return "new-jobs";
  return "important-notice";
}

export function filterFeedByPreferences<T extends FeedItem>(items: T[], preferences: unknown): T[] {
  // Older subscriptions may not have saved preferences; preserve their previous all-updates behaviour.
  if (!Array.isArray(preferences)) return items;
  const selected = new Set(preferences.filter((value): value is string => typeof value === "string"));
  return items.filter((item) => selected.has(preferenceForFeedItem(item)));
}
