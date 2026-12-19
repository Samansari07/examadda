import fs from "node:fs";
import assert from "node:assert/strict";
import {sanitizePostgresValue} from "./notice-text-sanitizer.mjs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const registry=JSON.parse(fs.readFileSync(path.join(root,"config/official-sources.json"),"utf8"));
const sql=fs.readFileSync(path.join(root,"supabase/migrations/202612190001_notice_intelligence_engine.sql"),"utf8");
const engine=fs.readFileSync(path.join(root,"scripts/notice-intelligence-engine.mjs"),"utf8");
const route=fs.readFileSync(path.join(root,"app/api/internal/notice-review/route.ts"),"utf8");
const candidateSql=fs.readFileSync(path.join(root,"supabase/migrations/202612200001_exam_data_candidates.sql"),"utf8");
const candidateEngine=fs.readFileSync(path.join(root,"scripts/generate-exam-data-candidates.mjs"),"utf8");
const page=fs.readFileSync(path.join(root,"app/admin/notice-review/page.tsx"),"utf8");
const errors=[];
const nul="\u0000";
assert.equal(sanitizePostgresValue("GAIL"+nul+" recruitment"),"GAIL recruitment","actual U+0000 must be removed from OCR text");
const nested=sanitizePostgresValue({title:"Notice"+nul, facts:["date"+nul], metadata:{snippet:"OCR"+nul+" text"}});
assert.deepEqual(nested,{title:"Notice",facts:["date"],metadata:{snippet:"OCR text"}},"nested JSON payloads must be recursively sanitized");
assert.equal(JSON.stringify(nested).includes(nul),false,"serialized database payload must not contain U+0000");
if(!engine.includes('import {sanitizePostgresValue} from "./notice-text-sanitizer.mjs";')||!engine.includes("JSON.stringify(sanitizePostgresValue(body))"))errors.push("Database payloads must pass through recursive PostgreSQL text sanitization.");
const ids=new Set();
for(const source of registry){
 if(!source.id||ids.has(source.id))errors.push("Missing/duplicate source id: "+source.id);
 ids.add(source.id);
 try{const u=new URL(source.updatesUrl);if(!["https:","http:"].includes(u.protocol))errors.push("Unsupported primary protocol: "+source.id)}catch{errors.push("Invalid primary URL: "+source.id)}
 for(const u of [...(source.fallbackUrls||[]),...(source.discoveryUrls||[])]){try{if(!["https:","http:"].includes(new URL(u).protocol))errors.push("Unsupported alternate protocol: "+source.id)}catch{errors.push("Invalid alternate URL: "+source.id)}}
}
for(const table of ["official_source_registry","official_source_checks","official_notices","notice_evidence","notice_review_queue","notice_audit_log"]){
 if(!sql.includes("create table if not exists public."+table))errors.push("Missing database table: "+table);
 if(!sql.includes("alter table public."+table+" enable row level security"))errors.push("RLS not enabled: "+table);
}
for(const token of ["document_sha256","canonical_url","review_required","pdftotext","SUPABASE_SERVICE_ROLE_KEY","notice_evidence","official_source_checks"]){if(!engine.includes(token))errors.push("Engine missing required capability: "+token)}
if(!route.includes("Authorization")||!route.includes("NOTICE_REVIEW_SECRET")||!route.includes("rpc/resolve_notice_review"))errors.push("Review API must use the protected transactional review RPC.");
if(!engine.includes("parsed.hostname.startsWith(\"www.\")")||!engine.includes("parsed.hostname=\"www.\"+parsed.hostname"))errors.push("Official source candidates must try www/non-www host variants.");
if(!engine.includes("system curl over IPv4 + HTTP/1.1")||!engine.includes('"-o",file'))errors.push("Official source fetch must include a curl IPv4/HTTP1.1 fallback.");
if(!engine.includes('sourceRun.health==="blocked"')||!engine.includes('sourceRun.health==="redirected"'))errors.push("Source health must distinguish blocked and redirected responses.");
if(!engine.includes("blocked:0,redirected:0,unreachable:0")||!engine.includes('else if(sourceRun.health==="blocked")local.blocked++')||!engine.includes('else if(sourceRun.health==="redirected")local.redirected++'))errors.push("Scan summary must count blocked, redirected, and unreachable sources separately.");
if(!page.includes("Approve & publish")||!page.includes("Open original official notice"))errors.push("Human review UI missing source/approval controls.");
if(!candidateSql.includes("create table if not exists public.exam_data_candidates")||!candidateSql.includes("alter table public.exam_data_candidates enable row level security")||!candidateSql.includes("revoke all on public.exam_data_candidates from anon, authenticated"))errors.push("Exam data candidate queue must be private and RLS-protected.");
if(!candidateEngine.includes("review_state:\"pending_review\"")||!candidateEngine.includes("never updates public exam records")||!candidateEngine.includes("--self-test"))errors.push("Exam data generator must create review-only proposals and include safety self-tests.");
if(errors.length){console.error("Notice intelligence validation failed:\n- "+errors.join("\n- "));process.exit(1)}
console.log("Notice intelligence validation passed:",registry.length,"official sources; 6 notice tables plus private exam candidate queue; review API and UI present.");
