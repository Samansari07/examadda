import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const portals: Array<{ keys: string[]; name: string; url: string }> = [
  { keys: ["upsc", "ias", "civil services"], name: "UPSC", url: "https://upsc.gov.in/" },
  { keys: ["ssc", "cgl", "chsl", "mts", "gd"], name: "SSC", url: "https://ssc.gov.in/" },
  { keys: ["railway", "rrb", "ntpc", "alp", "group d"], name: "Railway Recruitment Boards", url: "https://www.rrbcdg.gov.in/" },
  { keys: ["nta", "neet", "jee", "ugc net", "cuet"], name: "NTA", url: "https://nta.ac.in/" },
  { keys: ["ibps", "bank", "po", "clerk"], name: "IBPS", url: "https://www.ibps.in/" },
  { keys: ["sbi"], name: "State Bank of India Careers", url: "https://sbi.co.in/web/careers" },
  { keys: ["jharkhand", "jpsc", "jssc"], name: "Jharkhand recruitment", url: "https://www.jssc.jharkhand.gov.in/" },
  { keys: ["bpsc", "bihar"], name: "Bihar Public Service Commission", url: "https://bpsc.bihar.gov.in/" },
  { keys: ["opsc", "odisha"], name: "Odisha Public Service Commission", url: "https://opsc.gov.in/" },
  { keys: ["rbi"], name: "Reserve Bank of India", url: "https://opportunities.rbi.org.in/" },
];

const buckets = new Map<string, { count: number; resetAt: number }>();
function isAllowed(key: string) {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (bucket.count >= 20) return false;
  bucket.count += 1;
  return true;
}

async function findVerifiedNotices(question: string) {
  const base = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) return [];
  const terms = question.toLowerCase().match(/[a-z0-9]{3,}/g)?.slice(0, 5) ?? [];
  if (!terms.length) return [];
  const url = new URL("/rest/v1/official_notices", base);
  url.searchParams.set("status", "eq.verified");
  url.searchParams.set("select", "title,canonical_url,published_date,source_id");
  url.searchParams.set("or", "(" + terms.map((term) => "title.ilike.*" + term.replace(/[^a-z0-9]/g, "") + "*").join(",") + ")");
  url.searchParams.set("order", "published_date.desc.nullslast");
  url.searchParams.set("limit", "6");
  try {
    const response = await fetch(url, {
      headers: { apikey: key, Authorization: "Bearer " + key },
      cache: "no-store",
      signal: AbortSignal.timeout(6500),
    });
    if (!response.ok) return [];
    return await response.json();
  } catch {
    return [];
  }
}

function answerFor(question: string, notices: Array<{ title?: string; canonical_url?: string; published_date?: string }>) {
  const q = question.toLowerCase();
  const matched = portals.filter((portal) => portal.keys.some((key) => q.includes(key)));
  const lines = [
    "Main SarkariPrep ka free help assistant hoon. Main bina paid AI/API ke kaam karta hoon, isliye sirf available verified database aur official portal links ke basis par guide kar sakta hoon.",
  ];
  if (/eligib|eligible|qualification|age limit|umar|योग्यता/.test(q)) {
    lines.push("Eligibility exam aur recruitment cycle ke hisaab se badalti hai. Age, qualification, category relaxation aur cutoff date ko latest official notification ke PDF se confirm karein. Apni age, education aur category batayein; main aapko check karne ke points bata sakta hoon.");
  } else if (/syllabus|pattern|paper|subject/.test(q)) {
    lines.push("Syllabus aur exam pattern ke liye latest official notification ya commission ke syllabus section ko follow karein. Purane cycle ka syllabus current cycle se alag ho sakta hai.");
  } else if (/date|last date|form|apply|vacancy|bharti|result|admit|notification/.test(q)) {
    lines.push("Current dates ya vacancy count ko bina latest official notice ke confirm nahi maana ja sakta. Neeche diye verified database records ko bhi original notice se cross-check karein.");
  } else {
    lines.push("Main exam selection, eligibility-check process, syllabus navigation aur official notification dhoondhne mein madad kar sakta hoon. Kisi current date, vacancy ya result ko bina official notice ke confirmed nahi kahunga.");
  }
  if (matched.length) {
    lines.push("\nRelevant official portals:");
    for (const portal of matched.slice(0, 3)) lines.push("- " + portal.name + ": " + portal.url);
  }
  if (notices.length) {
    lines.push("\nSarkariPrep database ke verified matching records (original PDF ko final authority maanein):");
    for (const notice of notices) {
      lines.push("- " + (notice.title || "Official notice") + (notice.published_date ? " | " + notice.published_date : "") + (notice.canonical_url ? " | " + notice.canonical_url : ""));
    }
  } else {
    lines.push("\nIs query ke liye database mein matching verified notice nahi mila. Relevant commission ke official portal par latest notice check karein.");
  }
  lines.push("\nAap exam/department ka exact naam aur apna sawal likhein. Main aapko official source tak pahunchne aur notification ke points samajhne mein guide karunga.");
  return lines.join("\n");
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!isAllowed(ip)) return NextResponse.json({ error: "Thodi der baad dobara try karein." }, { status: 429 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const question = typeof (body as { question?: unknown })?.question === "string"
    ? (body as { question: string }).question.trim().slice(0, 1200)
    : "";
  if (!question) return NextResponse.json({ error: "Apna question likhein." }, { status: 400 });
  const notices = await findVerifiedNotices(question);
  return NextResponse.json({
    answer: answerFor(question, notices),
    citations: notices.map((notice: { canonical_url?: string }) => notice.canonical_url).filter(Boolean),
    mode: "free_official_source_helper",
  });
}
