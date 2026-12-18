import {NextResponse} from "next/server";
import {autoNotifications, autoNotificationMeta} from "@/lib/auto-notifications";
import {autoExamData, autoExamDataMeta} from "@/lib/auto-exam-data";
import {discoveredOfficialNotices, discoveryMeta} from "@/lib/discovered-official-notices";
import {sourceStatuses} from "@/lib/source-status";
import {isFeedUseful} from "@/lib/notification-feed";
import {assessDataFreshness, countFreshOverrides, countStaleOverrides} from "@/lib/automation-health";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const sources = Object.values(sourceStatuses);
  const healthy = sources.filter(s => s.health === "healthy").length;
  const degraded = sources.filter(s => s.health === "degraded").length;
  const unreachable = sources.filter(s => s.health === "unreachable" || s.ok === false).length;
  const usefulAutomatic = autoNotifications.filter(n => isFeedUseful(n)).length;
  const usefulDiscovered = discoveredOfficialNotices.filter(n => isFeedUseful(n)).length;
  const generatedAt = String(discoveryMeta.generatedAt || autoNotificationMeta.generatedAt || "");
  const freshness = assessDataFreshness(generatedAt);
  const freshOverrides = countFreshOverrides(autoExamData);
  const staleOverrides = countStaleOverrides(autoExamData);
  const warnings: string[] = [];

  if (unreachable) warnings.push(`${unreachable}/${sources.length} official sources are unreachable or failed`);
  if (Object.keys(autoExamData).length === 0) warnings.push("No structured exam overrides were generated; discovered notices do not automatically update catalogue dates or vacancies");
  else if (freshOverrides === 0) warnings.push("No structured exam overrides currently meet the fresh, high-confidence evidence requirements");
  if (staleOverrides) warnings.push(`${staleOverrides} structured exam override(s) are explicitly marked stale and must not be presented as freshly verified`);
  if (freshness.status !== "fresh") warnings.push("The latest discovery feed is not fresh");
  if (usefulAutomatic + usefulDiscovered === 0) warnings.push("No useful notifications passed the public feed filter");

  return NextResponse.json({
    ok: warnings.length === 0,
    status: warnings.length === 0 ? "healthy" : "degraded",
    checkedAt: new Date().toISOString(),
    freshness: {status: freshness.status, generatedAt: generatedAt || null, ageHours: freshness.ageHours},
    sources: {total: sources.length, healthy, degraded, unreachable},
    feed: {automatic: autoNotifications.length, automaticUseful: usefulAutomatic, discovered: discoveredOfficialNotices.length, discoveredUseful: usefulDiscovered, generatedAt: autoNotificationMeta.generatedAt},
    structuredExamData: {count: Object.keys(autoExamData).length, fresh: freshOverrides, stale: staleOverrides, generatedAt: autoExamDataMeta.generatedAt},
    discovery: {registeredSources: discoveryMeta.registeredSources, checkedSources: discoveryMeta.checkedSources, generatedAt: discoveryMeta.generatedAt},
    warnings
  }, {headers: {"Cache-Control": "no-store, max-age=0"}});
}
