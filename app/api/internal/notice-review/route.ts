import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(request: NextRequest) {
  const expected = process.env.NOTICE_REVIEW_SECRET || process.env.CRON_SECRET;
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || "";
  return Boolean(expected && supplied && supplied === expected);
}

function dbUrl(path: string) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase server credentials are not configured.");
  return { url: url.replace(/\/$/, "") + "/rest/v1/" + path, key };
}

async function db(path: string, method = "GET", body?: unknown) {
  const { url, key } = dbUrl(path);
  const response = await fetch(url, {
    method,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const raw = await response.text();
  if (!response.ok) throw new Error(`Database request failed (${response.status}): ${raw.slice(0, 400)}`);
  return raw ? JSON.parse(raw) : [];
}

export async function GET(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const rows = await db("notice_review_queue?select=id,priority,reason,state,created_at,official_notices(id,title,canonical_url,notice_type,confidence,document_sha256,extracted_facts,review_reason,notice_evidence(id,field_name,field_value,source_url,page_number,snippet,extraction_method,confidence))&state=in.(pending,in_review)&order=created_at.asc&limit=100");
    const sources = await db("official_source_registry?select=id,organization,region,primary_url,health,last_checked_at,last_success_at,consecutive_failures,last_error&order=region.asc,organization.asc&limit=200");
    return NextResponse.json({ items: rows, sources });
  } catch (error) {
    return NextResponse.json({ error: String((error as Error).message || error) }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = await request.json();
    const reviewId = String(body.reviewId || "");
    const decision = String(body.decision || "");
    const note = String(body.note || "").slice(0, 2000);
    if (!reviewId || !["approve", "reject"].includes(decision)) {
      return NextResponse.json({ error: "reviewId and a valid decision are required." }, { status: 400 });
    }
    const result = await db("rpc/resolve_notice_review", "POST", {
      p_review_id: reviewId,
      p_decision: decision,
      p_note: note || null,
    });
    return NextResponse.json(result?.[0] || result || { success: true });
  } catch (error) {
    return NextResponse.json({ error: String((error as Error).message || error) }, { status: 500 });
  }
}
