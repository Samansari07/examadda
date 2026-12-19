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

type LiveSource = {id:string; organization:string; region:string; health:string; last_checked_at:string|null; last_success_at:string|null; consecutive_failures:number};

type CandidateStats = {pending_review:number;approved:number;rejected:number;applied:number};
async function getCandidateStats(): Promise<CandidateStats|null> {
 const base=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!base||!key)return null;
 try {
  const response=await fetch(base.replace(/\\/$/,"")+"/rest/v1/exam_data_candidates?select=review_state&limit=5000",{headers:{apikey:key,Authorization:`Bearer ${key}`},cache:"no-store",signal:AbortSignal.timeout(8000)});
  if(!response.ok)throw new Error(`Candidate queue returned HTTP ${response.status}`);
  const rows=await response.json() as {review_state:string}[];
  return rows.reduce((out,row)=>{if(row.review_state in out)out[row.review_state as keyof CandidateStats]++;return out;},{pending_review:0,approved:0,rejected:0,applied:0});
 } catch { return null; }
}

async function getLiveSources(): Promise<{rows:LiveSource[]; mode:"database"|"snapshot"; error?:string}> {
  const base = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) return {rows:[], mode:"snapshot", error:"Supabase server credentials are not configured"};
  try {
    const response = await fetch(base.replace(/\/$/,"") + "/rest/v1/official_source_registry?select=id,organization,region,health,last_checked_at,last_success_at,consecutive_failures&enabled=eq.true&order=region.asc,organization.asc&limit=200", {
      headers: {apikey:key, Authorization:`Bearer ${key}`},
      cache:"no-store",
      signal:AbortSignal.timeout(8000)
    });
    if (!response.ok) throw new Error(`Supabase source registry returned HTTP ${response.status}`);
    const rows = await response.json() as LiveSource[];
    return {rows, mode:"database"};
  } catch (error) {
    return {rows:[], mode:"snapshot", error:String((error as Error).message || error)};
  }
}

export async function GET() {
  const [live, candidateStats] = await Promise.all([getLiveSources(), getCandidateStats()]);
  const snapshot = Object.values(sourceStatuses);
  const sources = live.mode === "database" ? live.rows : snapshot;
  const healthy = sources.filter(s => s.health === "healthy").length;
  const degraded = sources.filter(s => s.health === "degraded").length;
  const blocked = sources.filter(s => s.health === "blocked").length;
  const redirected = sources.filter(s => s.health === "redirected").length;
  const unreachable = sources.filter(s => s.health === "unreachable" || ("ok" in s && s.ok === false)).length;
  const usefulAutomatic = autoNotifications.filter(n => isFeedUseful(n)).length;
  const usefulDiscovered = discoveredOfficialNotices.filter(n => isFeedUseful(n)).length;
  const generatedAt = String(discoveryMeta.generatedAt || autoNotificationMeta.generatedAt || "");
  const freshness = assessDataFreshness(generatedAt);
  const freshOverrides = countFreshOverrides(autoExamData);
  const staleOverrides = countStaleOverrides(autoExamData);
  const warnings: string[] = [];

  if (live.mode !== "database") warnings.push("Live source registry unavailable; source counts are a generated snapshot, not live database health");
  if (candidateStats === null) warnings.push("Exam-data candidate queue is unavailable; structured exam data cannot be confirmed");
  else if (candidateStats.pending_review) warnings.push(`${candidateStats.pending_review} evidence-backed exam-data candidate(s) await human review`);
  if (unreachable || blocked || redirected) warnings.push(`${unreachable + blocked + redirected}/${sources.length} official sources are unreachable, blocked or redirected`);
  if (degraded) warnings.push(`${degraded} official source(s) are using fallback endpoints`);
  if (Object.keys(autoExamData).length === 0) warnings.push("No structured exam overrides were generated; discovered notices do not automatically update catalogue dates or vacancies");
  else if (freshOverrides === 0) warnings.push("No structured exam overrides currently meet the fresh, high-confidence evidence requirements");
  if (staleOverrides) warnings.push(`${staleOverrides} structured exam override(s) are explicitly marked stale and must not be presented as freshly verified`);
  if (freshness.status !== "fresh") warnings.push("The latest discovery feed is not fresh");
  if (usefulAutomatic + usefulDiscovered === 0) warnings.push("No useful notifications passed the public feed filter");

  return NextResponse.json({
    ok: warnings.length === 0,
    status: warnings.length === 0 ? "healthy" : "degraded",
    checkedAt: new Date().toISOString(),
    sourceHealthMode: live.mode,
    sourceHealthError: live.error || null,
    freshness: {status: freshness.status, generatedAt: generatedAt || null, ageHours: freshness.ageHours},
    sources: {total: sources.length, healthy, degraded, blocked, redirected, unreachable, lastCheckedAt: live.mode === "database" ? live.rows.reduce((latest,s) => s.last_checked_at && (!latest || s.last_checked_at > latest) ? s.last_checked_at : latest, null as string|null) : null},
    feed: {automatic: autoNotifications.length, automaticUseful: usefulAutomatic, discovered: discoveredOfficialNotices.length, discoveredUseful: usefulDiscovered, generatedAt: autoNotificationMeta.generatedAt},
    structuredExamData: {count: Object.keys(autoExamData).length, fresh: freshOverrides, stale: staleOverrides, generatedAt: autoExamDataMeta.generatedAt, candidates: candidateStats},
    discovery: {registeredSources: discoveryMeta.registeredSources, checkedSources: discoveryMeta.checkedSources, generatedAt: discoveryMeta.generatedAt},
    warnings
  }, {headers: {"Cache-Control": "no-store, max-age=0"}});
}
