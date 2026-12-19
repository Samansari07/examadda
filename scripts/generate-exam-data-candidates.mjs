#!/usr/bin/env node
const base=process.env.SUPABASE_URL;
const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
const api=base?base.replace(/\/$/,"")+"/rest/v1/":null;
async function db(path,method="GET",body){
 const r=await fetch(api+path,{method,headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json",Prefer:"resolution=merge-duplicates,return=representation"},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(20000)});
 const t=await r.text();if(!r.ok)throw new Error("Supabase "+r.status+": "+t.slice(0,500));return t?JSON.parse(t):[];
}
const norm=s=>String(s||"").toLowerCase().normalize("NFKD").replace(/[’']/g,"").replace(/[^a-z0-9]+/g," ").trim();
const aliases=[
 {slug:"ibps-po",source:"ibps",terms:["crp po","po mts","probationary officers management trainees"]},
 {slug:"ibps-clerk",source:"ibps",terms:["crp csa","customer service associate","crp clerks"]},
 {slug:"ibps-rrb",source:"ibps",terms:["crp rrbs","officers scale","office assistants"]},
 {slug:"sbi-po",source:"sbi",terms:["probationary officer","sbi po"]},
 {slug:"sbi-clerk",source:"sbi",terms:["junior associate","customer support sales"]},
 {slug:"ssc-cgl",source:"ssc",terms:["combined graduate level","ssc cgl"]},
 {slug:"ssc-chsl",source:"ssc",terms:["combined higher secondary","ssc chsl"]},
 {slug:"upsc-civil-services",source:"upsc",terms:["civil services examination","upsc cse"]},
 {slug:"upsc-nda",source:"upsc",terms:["national defence academy","nda examination"]},
 {slug:"upsc-cds",source:"upsc",terms:["combined defence services","cds examination"]},
 {slug:"rrb-ntpc",source:"rrb",terms:["non technical popular categories","rrb ntpc"]}
];
const dateToIso=value=>{
 const s=String(value||"").trim();
 let m=s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
 if(m){const d=Number(m[1]),mo=Number(m[2]),y=Number(m[3]);const dt=new Date(Date.UTC(y,mo-1,d));if(dt.getUTCFullYear()===y&&dt.getUTCMonth()===mo-1&&dt.getUTCDate()===d&&y>=2020&&y<=2035)return dt.toISOString().slice(0,10);return null;}
 m=s.match(/^(\d{4})-(\d{2})-(\d{2})$/);if(m){const y=Number(m[1]);if(y>=2020&&y<=2035&&!Number.isNaN(Date.parse(s)))return s;}
 return null;
};
function safeFields(evidence){
 const fields={};const accepted=[];
 for(const e of evidence){
  const field=String(e.field_name||"");const value=String(e.field_value||"").trim();const snippet=String(e.snippet||"");
  if(!value||!snippet||!e.source_url)continue;
  if(field==="application_last_date"&&/(last date for online (?:registration|application|submission)|last date to apply|closing date for (?:online )?application|apply online till)/i.test(snippet)){
   const date=dateToIso(value);if(date){fields.applicationEnd=date;accepted.push(e);}
  }else if(field==="exam_date"&&/(date of (?:the )?examination|examination will be held|exam(?:ination)? date|scheduled to be held on)/i.test(snippet)){
   const date=dateToIso(value);if(date){fields.examDate=date;accepted.push(e);}
  }else if(field==="vacancies"&&/(total (?:number of )?vacancies|number of vacancies|total posts|total number of posts|vacancies\s*[:：-])/i.test(snippet)){
   const n=Number(value.replace(/,/g,""));if(Number.isInteger(n)&&n>0&&n<=100000&&!(n>=1900&&n<=2099)&&!/(vacancies of\s+20\d{2})/i.test(snippet)){fields.vacancies=String(n);accepted.push(e);}
  }else if(field==="age_limit"){
   const m=value.match(/^(\d{1,2})\s*[-–to]+\s*(\d{1,2})$/i);if(m){const lo=Number(m[1]),hi=Number(m[2]);if(lo>=16&&hi<=70&&lo<=hi){fields.minAge=lo;fields.maxAge=hi;accepted.push(e);}}
  }
 }
 return {fields,evidence:accepted};
}
if(process.argv.includes("--self-test")){
 const test=(name,ok)=>{if(!ok)throw new Error("self-test failed: "+name);console.log("OK",name)};
 test("valid date",dateToIso("20.07.2026")==="2026-07-20");
 test("reject impossible date",dateToIso("31.02.2026")===null);
 test("reject out-of-window year",dateToIso("20.07.2040")===null);
 const wrong=safeFields([{field_name:"vacancies",field_value:"2027",source_url:"https://ibps.in/a",snippet:"Vacancies of 2027-28"},{field_name:"application_last_date",field_value:"20.07.2027",source_url:"https://ibps.in/a",snippet:"last date of receipt of application for ex-servicemen certificate i.e., 20.07.2027"}]);
 test("reject vacancy year and unrelated date",Object.keys(wrong.fields).length===0);
 const good=safeFields([{field_name:"vacancies",field_value:"120",source_url:"https://ibps.in/a",snippet:"Total number of vacancies: 120"},{field_name:"application_last_date",field_value:"20.07.2026",source_url:"https://ibps.in/a",snippet:"Last date for online application is 20.07.2026"}]);
 test("accept contextual vacancy and application deadline",good.fields.vacancies==="120"&&good.fields.applicationEnd==="2026-07-20");
 test("reject one-number age extraction",Object.keys(safeFields([{field_name:"age_limit",field_value:"1",source_url:"https://ibps.in/a",snippet:"age relaxation"}]).fields).length===0);
 process.exit(0);
}
if(!base||!key)throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required");
const [exams,notices]=await Promise.all([
 db("exams?select=id,slug,name,recruiting_body&limit=1000"),
 db("official_notices?select=id,source_id,title,canonical_url,document_sha256,status,confidence,extracted_facts,notice_evidence(field_name,field_value,source_url,document_sha256,page_number,snippet,extraction_method,confidence)&status=not.in.(rejected,superseded)&limit=1000")
]);
const bySlug=new Map(exams.map(x=>[x.slug,x]));
const stats={notices:notices.length,matched:0,proposed:0,skippedNoMatch:0,skippedNoSafeFields:0,errors:[]};
for(const notice of notices){
 const title=norm(notice.title);
 const match=aliases.find(a=>a.source===notice.source_id&&a.terms.some(term=>title.includes(norm(term))));
 if(!match){stats.skippedNoMatch++;continue;}
 const exam=bySlug.get(match.slug);if(!exam){stats.skippedNoMatch++;continue;}
 stats.matched++;
 const safe=safeFields(notice.notice_evidence||[]);
 if(!Object.keys(safe.fields).length){stats.skippedNoSafeFields++;continue;}
 const evidence=safe.evidence.map(e=>({field:e.field_name,value:e.field_value,sourceUrl:e.source_url,documentSha256:e.document_sha256,page:e.page_number,snippet:e.snippet,method:e.extraction_method,confidence:Number(e.confidence||0)}));
 const sourceEvidence=evidence.every(e=>e.sourceUrl===notice.canonical_url&&(!notice.document_sha256||e.documentSha256===notice.document_sha256));
 if(!sourceEvidence){stats.skippedNoSafeFields++;continue;}
 const confidence=Math.min(Number(notice.confidence||0),...evidence.map(e=>e.confidence||0));
 const row={notice_id:notice.id,exam_id:exam.id,candidate_data:safe.fields,evidence,confidence,matching_rule:"registered-source-id + exact exam-cycle title alias",review_state:"pending_review",review_reason:"Evidence-backed proposal only. A human reviewer must confirm the exam cycle and every field; this pipeline never updates public exam records."};
 try{await db("exam_data_candidates?on_conflict=notice_id,exam_id","POST",row);stats.proposed++;}
 catch(e){stats.errors.push({noticeId:notice.id,error:String(e.message||e)});}
}
console.log(JSON.stringify(stats,null,2));
if(stats.errors.length)process.exitCode=1;
