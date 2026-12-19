#!/usr/bin/env node
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {createHash} from "node:crypto";
import {sanitizePostgresValue} from "./notice-text-sanitizer.mjs";
import {fileURLToPath} from "node:url";

const execFileAsync=promisify(execFile);
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const registry=JSON.parse(await fs.readFile(path.join(root,"config/official-sources.json"),"utf8"));
const baseUrl=process.env.SUPABASE_URL;
const serviceKey=process.env.SUPABASE_SERVICE_ROLE_KEY;
const hasDb=Boolean(baseUrl&&serviceKey);
const headers={"user-agent":"SarkariPrep-NoticeIntelligence/1.0 (+https://sarkariprep.online)","accept":"text/html,application/xhtml+xml,application/pdf,application/xml;q=0.9,*/*;q=0.8"};
const now=()=>new Date().toISOString();
const sha=s=>createHash("sha256").update(s).digest("hex");
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const clean=s=>sanitizePostgresValue(String(s||"")).replace(/<script\b[\s\S]*?<\/script>/gi," ").replace(/<style\b[\s\S]*?<\/style>/gi," ").replace(/<[^>]+>/g," ").replace(/&nbsp;|&#160;/gi," ").replace(/&amp;/gi,"&").replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/\s+/g," ").trim();
const noticeWords=/recruitment|vacancy|vacancies|advertisement|notification|public notice|exam date|application|corrigendum|schedule|engagement|selection|admission|counselling|counseling|answer key|result/i;
const rejectWords=/tender|procurement|supplier|vendor|purchase|annual report|audited results|quarterly results|investor relations|privacy policy|cookie policy/i;
const noiseTitle=/^(home|about|contact|login|register|notice|notices|notification|notifications|recruitment|careers|current openings|read more|click here|important links|quick links)$/i;
function canonical(raw){try{const u=new URL(raw);u.hash="";return u.href}catch{return null}}
function allowedHost(candidate,primary){try{const a=new URL(candidate).hostname.replace(/^www\./,"");const b=new URL(primary).hostname.replace(/^www\./,"");return a===b||a.endsWith("."+b)}catch{return false}}
function linksFromHtml(html,pageUrl,source){
 const found=[];const re=/<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;let m;
 while((m=re.exec(html))&&found.length<25){const title=clean(m[2]);let url=null;try{url=canonical(new URL(m[1],pageUrl).href)}catch{}if(!url||!allowedHost(url,pageUrl)||title.length<14||title.length>240||noiseTitle.test(title)||rejectWords.test(title+" "+url)||!noticeWords.test(title+" "+url))continue;found.push({title,url})}
 return [...new Map(found.map(x=>[x.url,x])).values()];
}
function linksFromXml(xml,pageUrl){
 const found=[];
 const push=(title,raw)=>{
  let url=null;try{url=canonical(new URL(raw,pageUrl).href)}catch{}
  const cleanTitle=clean(title);
  if(!url||!allowedHost(url,pageUrl)||cleanTitle.length<12||cleanTitle.length>240||noiseTitle.test(cleanTitle)||rejectWords.test(cleanTitle+" "+url)||!noticeWords.test(cleanTitle+" "+url))return;
  found.push({title:cleanTitle,url});
 };
 const itemRe=/<item\\b[\\s\\S]*?<title[^>]*>([\\s\\S]*?)<\\/title>[\\s\\S]*?<link[^>]*>([\\s\\S]*?)<\\/link>[\\s\\S]*?<\\/item>/gi;
 let m;while((m=itemRe.exec(xml))&&found.length<30)push(m[1],m[2].trim());
 const atomRe=/<entry\\b[\\s\\S]*?<title[^>]*>([\\s\\S]*?)<\\/title>[\\s\\S]*?<link\\b[^>]*href=["']([^"']+)["'][^>]*>[\\s\\S]*?<\\/entry>/gi;
 while((m=atomRe.exec(xml))&&found.length<30)push(m[1],m[2]);
 const locRe=/<loc[^>]*>([\\s\\S]*?)<\\/loc>/gi;
 while((m=locRe.exec(xml))&&found.length<30){const raw=m[1].trim();const title=decodeURIComponent(raw.split("/").pop()||"Official notice").replace(/[._-]+/g," ");push(title,raw)}
 return [...new Map(found.map(x=>[x.url,x])).values()];
}
async function fetchWithRetry(url){
 let last=null;
 for(let attempt=1;attempt<=2;attempt++){
  const start=Date.now();
  try{
   const response=await fetch(url,{headers,redirect:"follow",signal:AbortSignal.timeout(10000)});
   const type=response.headers.get("content-type")||"";
   if(!response.ok)throw Object.assign(new Error("HTTP "+response.status),{code:"HTTP_"+response.status,status:response.status});
   const bytes=Buffer.from(await response.arrayBuffer());
   if(bytes.length>24*1024*1024)throw Object.assign(new Error("Response exceeds 24 MB limit"),{code:"SIZE_LIMIT"});
   return {ok:true,url:response.url||url,requestedUrl:url,status:response.status,type,bytes,ms:Date.now()-start,attempt,transport:"fetch"};
  }catch(e){last={ok:false,url,ms:Date.now()-start,attempt,code:e.code||e.name||"FETCH_ERROR",error:String(e.message||e)};if(attempt===1)await sleep(400)}
 }
 // Government portals frequently reject Node/undici TLS or HTTP fingerprints.
 // Retry once with the runner's system curl over IPv4 + HTTP/1.1 before marking a source failed.
 const curlStart=Date.now();
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),"sp-source-fetch-"));
 const file=path.join(dir,"response.bin");
 try{
  const {stdout}=await execFileAsync("curl",[
   "-sS","-L","--ipv4","--http1.1","--connect-timeout","5","--max-time","14",
   "-A",headers["user-agent"],"-H","Accept: "+headers.accept,"-H","Accept-Language: en-IN,en;q=0.9",
   "-H","Cache-Control: no-cache","-o",file,
   "-w","__SARKARIPREP_META__%{http_code}\n%{content_type}\n%{url_effective}",url
  ],{timeout:17000,maxBuffer:1024*1024});
  const marker=stdout.lastIndexOf("__SARKARIPREP_META__");
  if(marker<0)throw new Error("curl did not return HTTP metadata");
  const meta=stdout.slice(marker+"__SARKARIPREP_META__".length).trim().split("\n");
  const status=Number(meta[0]||0),type=meta[1]||"",finalUrl=meta.slice(2).join("\n").trim()||url;
  const bytes=await fs.readFile(file).catch(()=>Buffer.alloc(0));
  if(status>=200&&status<300&&bytes.length<=24*1024*1024){
   return {ok:true,url:finalUrl,requestedUrl:url,status,type,bytes,ms:Date.now()-curlStart,attempt:3,transport:"curl"};
  }
  last={ok:false,url,ms:Date.now()-curlStart,attempt:3,code:status?"HTTP_"+status:"CURL_ERROR",error:"curl fallback returned HTTP "+(status||"unknown")};
 }catch(e){
  last={ok:false,url,ms:Date.now()-curlStart,attempt:3,code:"CURL_ERROR",error:String(e.message||e),previousError:last?.error||null};
 }finally{await fs.rm(dir,{recursive:true,force:true}).catch(()=>{})}
 return last;
}
async function textFromPayload(payload){
 const isPdf=/pdf/i.test(payload.type)||payload.bytes.subarray(0,4).toString()==="%PDF";
 const isImage=String(payload.type||"").toLowerCase().startsWith("image/")||payload.bytes[0]===0xff&&payload.bytes[1]===0xd8||payload.bytes.subarray(0,4).toString()==="GIF8"||payload.bytes[0]===0x89&&payload.bytes[1]===0x50&&payload.bytes[2]===0x4e&&payload.bytes[3]===0x47;
 if(isPdf||isImage){
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),"sp-notice-"));const ext=isPdf?"pdf":(/png/i.test(payload.type)?"png":/gif/i.test(payload.type)?"gif":"jpg");const file=path.join(dir,"notice."+ext);
  try{await fs.writeFile(file,payload.bytes);let txt="";let method="pdf_text_unavailable";
   if(isPdf){try{const r=await execFileAsync("pdftotext",["-layout",file,"-"],{maxBuffer:12*1024*1024,timeout:20000});txt=r.stdout||"";if(txt.trim())method="pdftotext"}catch{}}
   if((!txt.trim()||isImage)&&process.env.ENABLE_OCR==="true"){
    if(isPdf){const prefix=path.join(dir,"page");try{await execFileAsync("pdftoppm",["-f","1","-l","12","-r","150","-png",file,prefix],{timeout:30000,maxBuffer:1024*1024});const files=(await fs.readdir(dir)).filter(x=>x.endsWith(".png")).sort();const pages=[];for(const f of files){try{const r=await execFileAsync("tesseract",[path.join(dir,f),"stdout","-l","eng+hin"],{timeout:20000,maxBuffer:2*1024*1024});pages.push(r.stdout||"")}catch{}}if(pages.join("\\f").trim()){txt=pages.join("\\f");method="pdf_ocr"}}catch{}}
    else{try{const r=await execFileAsync("tesseract",[file,"stdout","-l","eng+hin"],{timeout:30000,maxBuffer:3*1024*1024});txt=r.stdout||"";method=txt.trim()?"image_ocr":"image_text_unavailable"}catch{method="image_text_unavailable"}}
   }
   txt=sanitizePostgresValue(txt);
   return {text:txt,pages:txt.split("\\f").map(x=>x.trim()).filter(Boolean),method};
  }finally{await fs.rm(dir,{recursive:true,force:true})}
 }
 const html=sanitizePostgresValue(payload.bytes.toString("utf8"));return {text:clean(html),pages:[clean(html)],method:"html_text"};
}
function extractFacts(text){
 const facts=[];
 const add=(field,value,regex)=>{
  if(!value)return;
  const at=text.search(regex);
  const snippet=text.slice(Math.max(0,at-130),Math.min(text.length,at+260)).replace(/\s+/g," ").trim();
  if(snippet)facts.push({field,value:String(value).trim(),snippet,method:"strict_context_regex"});
 };
 const datePattern=/\b\d{1,2}[./-]\d{1,2}[./-]\d{4}\b|\b\d{1,2}\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{4}\b/i;
 const appRegex=/(?:last date for online (?:registration|application|submission)|last date to apply|closing date for (?:online )?application|apply online till)[\s\S]{0,70}/i;
 const appAt=text.search(appRegex);
 if(appAt>=0){const chunk=text.slice(appAt,appAt+150);const d=chunk.match(datePattern);if(d)add("application_last_date",d[0],appRegex);}
 const examRegex=/(?:date of (?:the )?examination|examination will be held|exam(?:ination)? date|scheduled to be held on)[\s\S]{0,70}/i;
 const examAt=text.search(examRegex);
 if(examAt>=0){const chunk=text.slice(examAt,examAt+150);const d=chunk.match(datePattern);if(d)add("exam_date",d[0],examRegex);}
 const vacancyRegex=/(?:total (?:number of )?vacancies|number of vacancies|total posts|total number of posts|vacancies\s*[:：-])\s*(?:are\s*)?([\d,]{1,9})/i;
 const vacancyMatch=text.match(vacancyRegex);
 if(vacancyMatch){const n=Number(vacancyMatch[1].replace(/,/g,""));if(Number.isInteger(n)&&n>0&&n<=100000&&!(n>=1900&&n<=2099))add("vacancies",n,vacancyRegex);}
 const minAgeRegex=/(?:minimum age(?: limit)?|not less than)\s*(?:of\s*)?(\d{1,2})\s*years?/i;
 const maxAgeRegex=/(?:maximum age(?: limit)?|upper age limit|not more than)\s*(?:of\s*)?(\d{1,2})\s*years?/i;
 const min=text.match(minAgeRegex),max=text.match(maxAgeRegex);
 if(min&&max){const lo=Number(min[1]),hi=Number(max[1]);if(lo>=16&&hi<=70&&lo<=hi){add("age_limit",lo+"-"+hi,minAgeRegex);}}
 return facts;
}
function classify(title,text,facts){
 const core=facts.filter(x=>["application_last_date","exam_date","vacancies"].includes(x.field));
 const hasOfficialNotice=/notification|advertisement|public notice|corrigendum|recruitment|admission|counselling/i.test(title);
 const reason=!hasOfficialNotice?"Title does not clearly identify an official notice":!core.length?"No date or vacancy fact could be safely extracted": "Facts extracted conservatively; exam-cycle mapping and human review are mandatory before catalogue publication";
 // A source-host match and regex confidence alone are not proof that a notice
 // belongs to a particular exam cycle. Never auto-verify a notice here.
 return {confidence:Math.min(0.95,0.45+(hasOfficialNotice?0.2:0)+(core.length?0.15:0)+(text.length>1200?0.1:0)),core,reason,autoVerified:false};
}
async function db(pathName,method="GET",body){
 const res=await fetch(baseUrl.replace(/\/$/,"")+"/rest/v1/"+pathName,{method,headers:{apikey:serviceKey,authorization:"Bearer "+serviceKey,"content-type":"application/json",prefer:"resolution=merge-duplicates,return=representation"},body:body===undefined?undefined:JSON.stringify(sanitizePostgresValue(body)),signal:AbortSignal.timeout(15000)});
 const raw=await res.text();if(!res.ok)throw new Error("Supabase "+res.status+": "+raw.slice(0,600));return raw?JSON.parse(raw):null;
}
const local={runAt:now(),sourceCount:registry.length,checked:0,deferred:0,healthy:0,degraded:0,blocked:0,redirected:0,unreachable:0,notices:0,reviewRequired:0,autoVerified:0,errors:[],persistenceErrors:[],results:[]};
let nextSource=0;
async function processSource(source){
 // Honour the persisted exponential backoff. Previously next_retry_at was
 // written but never read, so every six-hour run retried even sources already
 // scheduled for a later retry.
 let previous=[];
 if(hasDb){
  try{previous=await db("official_source_registry?select=health,last_success_at,consecutive_failures,next_retry_at&id=eq."+encodeURIComponent(source.id)+"&limit=1")}catch(e){
   const failure={source:source.id,error:"Could not read retry schedule: "+String(e.message||e)};
   local.errors.push(failure);local.persistenceErrors.push(failure);
  }
 }
 const retryAt=previous?.[0]?.next_retry_at;
 if(process.env.FORCE_SOURCE_SCAN!=="true"&&retryAt&&Date.parse(retryAt)>Date.now()){
  local.deferred++;
  local.results.push({id:source.id,organization:source.organization,health:previous?.[0]?.health||"unknown",checkedAt:now(),pages:0,notices:0,deferredUntil:retryAt,error:"Deferred by persisted exponential backoff"});
  return;
 }
 const commonFeeds=["sitemap.xml","feed/","feed","rss.xml","atom.xml"].map(p=>{try{return new URL(p,source.updatesUrl).href}catch{return null}});
 const baseUrls=[source.updatesUrl,...(source.fallbackUrls||[]),...(source.discoveryUrls||[]),...commonFeeds].filter((x,i,a)=>x&&a.indexOf(x)===i);
 const urls=[...new Set(baseUrls.flatMap(u=>{const variants=[u];try{const parsed=new URL(u);if(parsed.hostname.startsWith("www."))parsed.hostname=parsed.hostname.slice(4);else parsed.hostname="www."+parsed.hostname;if(parsed.href!==u)variants.push(parsed.href)}catch{}return variants}))];
 const primaryHost=new URL(source.updatesUrl).hostname;
 const candidates=urls.filter(u=>{try{return new URL(u).protocol==="https:"}catch{return false}});
 const sourceRun={id:source.id,organization:source.organization,health:"unreachable",checkedAt:now(),pages:0,notices:0,error:null};
 const sourceRow={id:source.id,organization:source.organization,category:source.category,region:source.region,primary_url:source.updatesUrl,alternate_urls:source.fallbackUrls||[],discovery_urls:source.discoveryUrls||[],scope:source.scope||null,source_type:"official_portal",trust_level:"official",enabled:true};
 let fetched=[];
 for(const u of candidates.slice(0,8)){
  const p=await fetchWithRetry(u);
  if(p.ok){fetched.push(p);sourceRun.pages++;if(fetched.length>=4)break}else{sourceRun.error=p.code+": "+p.error;local.errors.push({source:source.id,...p})}
 }
 const failureCodes=local.errors.filter(x=>x.source===source.id).map(x=>String(x.code||""));
 const has403=failureCodes.some(x=>x==="HTTP_403");
 const hasRedirect=failureCodes.some(x=>/^HTTP_30[12378]$/.test(x));
 sourceRun.health=sourceRun.pages===0?(has403?"blocked":hasRedirect?"redirected":"unreachable"):(fetched[0]?.requestedUrl===source.updatesUrl?"healthy":"degraded");
 if(sourceRun.health==="healthy")local.healthy++;else if(sourceRun.health==="degraded")local.degraded++;else if(sourceRun.health==="blocked")local.blocked++;else if(sourceRun.health==="redirected")local.redirected++;else local.unreachable++;
 local.checked++;
 const candidatesNotices=[];
 for(const page of fetched){
  const contentType=page.type.toLowerCase();
  if(contentType.includes("pdf")||page.bytes.subarray(0,4).toString()==="%PDF"){
   const title=decodeURIComponent(new URL(page.url).pathname.split("/").pop()||"Official PDF notice").replace(/[-_]+/g," ").replace(/\.pdf$/i,"");
   if(noticeWords.test(title)&&!rejectWords.test(title))candidatesNotices.push({title,url:page.url,payload:page});
  }else{
   const html=page.bytes.toString("utf8");
   const xmlLike=/xml|rss|atom/i.test(contentType)||/^\\s*<\\?xml|<rss\\b|<feed\\b/i.test(html.slice(0,1000));
   const found=xmlLike?linksFromXml(html,page.url):linksFromHtml(html,page.url,source);
   for(const item of found)candidatesNotices.push({...item,payload:null});
  }
 }
 const unique=[...new Map(candidatesNotices.map(x=>[x.url,x])).values()].slice(0,6);
 for(const candidate of unique){
  let payload=candidate.payload;
  if(!payload){payload=await fetchWithRetry(candidate.url);if(!payload.ok)continue}
  const documentHash=sha(payload.bytes);
  const extracted=await textFromPayload(payload);
  const facts=extractFacts(extracted.text);
  const decision=classify(candidate.title,extracted.text,facts);
  if(!noticeWords.test(candidate.title)||rejectWords.test(candidate.title+" "+candidate.url))continue;
  const status=decision.autoVerified?"verified":"review_required";
  const notice={source_id:source.id,canonical_url:candidate.url,title:candidate.title,notice_type:/result|merit/i.test(candidate.title)?"result":/admit card|hall ticket/i.test(candidate.title)?"admit_card":/answer key/i.test(candidate.title)?"answer_key":"recruitment_notice",document_sha256:documentHash,document_mime:payload.type||null,published_date:null,extracted_text:extracted.text.slice(0,50000),extracted_facts:Object.fromEntries(facts.map(x=>[x.field,x.value])),confidence:decision.confidence,status,review_reason:decision.reason,last_seen_at:now()};
  sourceRun.notices++;local.notices++;if(status==="review_required")local.reviewRequired++;else local.autoVerified++;
  const evidence=facts.map(f=>({field_name:f.field,field_value:f.value,source_url:candidate.url,document_sha256:documentHash,page_number:Math.max(1,extracted.pages.findIndex(p=>p.includes(f.snippet.slice(0,30)))+1),snippet:f.snippet,extraction_method:extracted.method,confidence:decision.confidence}));
  if(hasDb){
   try{
    const existing=await db("official_notices?select=id,status,reviewed_at,reviewed_by&canonical_url=eq."+encodeURIComponent(candidate.url)+"&limit=1");
    let noticeId=existing?.[0]?.id;
    const isNew=!noticeId;
    if(isNew){const saved=await db("official_notices","POST",notice);noticeId=saved?.[0]?.id}
    else {
     const priorNotice=existing?.[0];
     const preserveHumanDecision=priorNotice?.status==="published"||priorNotice?.status==="rejected"||(priorNotice?.status==="verified"&&(priorNotice?.reviewed_at||priorNotice?.reviewed_by));
     await db("official_notices?id=eq."+encodeURIComponent(noticeId),"PATCH",{
      last_seen_at:now(),document_sha256:documentHash,document_mime:payload.type||null,
      extracted_text:extracted.text.slice(0,50000),extracted_facts:Object.fromEntries(facts.map(x=>[x.field,x.value])),
      confidence:decision.confidence,
      ...(preserveHumanDecision?{}:{status:"review_required",review_reason:decision.reason})
     });
    }
    if(noticeId&&evidence.length)await db("notice_evidence?on_conflict=notice_id,field_name,field_value,page_number","POST",evidence.map(x=>({...x,notice_id:noticeId})));
    if(noticeId&&status==="review_required"&&existing?.[0]?.status!=="published"&&existing?.[0]?.status!=="rejected"){
      const prior=await db("notice_review_queue?select=id&notice_id=eq."+encodeURIComponent(noticeId)+"&limit=1");
      if(!prior?.length)await db("notice_review_queue","POST",{notice_id:noticeId,priority:decision.core.length?"high":"normal",reason:decision.reason,state:"pending"});
    }
    if(noticeId&&isNew)await db("notice_audit_log","POST",{notice_id:noticeId,actor:"notice-intelligence-bot",action:"notice_detected",after_data:{status,confidence:decision.confidence,document_sha256:documentHash,evidence_count:evidence.length},note:decision.reason});
   }catch(e){const failure={source:source.id,url:candidate.url,error:String(e.message||e)};local.errors.push(failure);local.persistenceErrors.push(failure)}
  }
 }
 if(hasDb){
  try{
   const failures=sourceRun.pages?0:Number(previous?.[0]?.consecutive_failures||0)+1;
   const retryDelay=Math.min(24*60,30*Math.pow(2,Math.min(failures-1,5)));
   await db("official_source_registry?on_conflict=id","POST",{...sourceRow,health:sourceRun.health,last_checked_at:sourceRun.checkedAt,last_success_at:sourceRun.pages?sourceRun.checkedAt:(previous?.[0]?.last_success_at||null),consecutive_failures:failures,last_error:sourceRun.pages?null:sourceRun.error,updated_at:now(),next_retry_at:sourceRun.pages?null:new Date(Date.now()+retryDelay*60*1000).toISOString()});
   await db("official_source_checks","POST",{source_id:source.id,requested_url:source.updatesUrl,final_url:fetched[0]?.url||null,http_status:fetched[0]?.status||null,response_ms:fetched[0]?.ms||null,content_type:fetched[0]?.type||null,outcome:sourceRun.health,error_code:sourceRun.pages?null:(sourceRun.health==="blocked"?"HTTP_403":sourceRun.health==="redirected"?"HTTP_REDIRECT":"FETCH_FAILED"),error_message:sourceRun.error,attempt:fetched[0]?.attempt||2,metadata:{pages:sourceRun.pages,notice_candidates:sourceRun.notices,health_classification:sourceRun.health}});
  }catch(e){const failure={source:source.id,error:String(e.message||e)};local.errors.push(failure);local.persistenceErrors.push(failure)}
 }
 local.results.push(sourceRun);
}
const workers=Array.from({length:8},async()=>{while(true){const i=nextSource++;if(i>=registry.length)return;await processSource(registry[i]);}});
await Promise.all(workers);
const outDir=path.join(root,"artifacts","notice-intelligence");await fs.mkdir(outDir,{recursive:true});
await fs.writeFile(path.join(outDir,"last-run.json"),JSON.stringify(local,null,2));
console.log(JSON.stringify({...local,results:local.results.map(x=>({...x,error:x.error?String(x.error).slice(0,160):null}))},null,2));
if(hasDb&&local.persistenceErrors.length>0){console.error("Database persistence failures:",local.persistenceErrors.length);process.exitCode=1};
if(!hasDb)console.warn("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing: discovery completed locally; evidence was not persisted to the database.");
