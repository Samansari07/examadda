import {autoExamData} from "@/lib/auto-exam-data";
import {currentExamOverrides} from "@/lib/current-exam-overrides";
import {sourceStatuses} from "@/lib/source-status";
import {autoNotifications} from "@/lib/auto-notifications";
import {inferExamLifecycle, type ExamLifecycle} from "@/lib/exam-lifecycle";

// DATA INTEGRITY HARDENING
export type Exam={
 slug:string; name:string; organization:string; category:string; vacancies:string;
 minAge:number; maxAge:number; qualifications:string; categories:string[];
 examDate:string; lastDate:string; officialUrl:string; salary:string;
 status?: "cycle"|"family"; description?:string;
 dataStatus?: "official-verified"|"official-calendar"|"historical-reference"|"reference-family"; dataCertainty?: "confirmed"|"tentative"|"calendar"; lastVerified?: string; sourceUrl?: string; notificationUrl?: string; applyUrl?: string; applicationStatus?: "open"|"closed"|"upcoming"|"unknown"; lifecycleSourceHosts?: string[]; lifecycleKeywords?: string[]; lifecycleStatus?: ExamLifecycle;
};

const cycleExams:Exam[]=[
{slug:"upsc-cse-2026",name:"UPSC Civil Services Examination 2026",organization:"UPSC",category:"Civil Services",vacancies:"933",minAge:21,maxAge:32,qualifications:"Graduate degree",categories:["General","OBC","SC","ST"],examDate:"2026-05-24",lastDate:"2026-02-03",officialUrl:"https://upsc.gov.in",salary:"₹56,100–₹2,50,000+ basic pay range by level"},
{slug:"ssc-cgl-2026",name:"SSC CGL 2026",organization:"Staff Selection Commission",category:"Central Government",vacancies:"Notification-wise",minAge:18,maxAge:32,qualifications:"Graduate degree",categories:["General","OBC","SC","ST"],examDate:"2026-09-01",lastDate:"2026-07-31",officialUrl:"https://ssc.gov.in",salary:"Pay Level 4–7"},
{slug:"ibps-po-2026",name:"IBPS PO/MT XVI",organization:"IBPS",category:"Banking",vacancies:"Notification-wise",minAge:20,maxAge:30,qualifications:"Graduate degree",categories:["General","OBC","SC","ST"],examDate:"2026-08-22",lastDate:"2026-07-01",officialUrl:"https://ibps.in",salary:"Bank officer scale"},
{slug:"ibps-clerk-2026",name:"IBPS Customer Service Associate XVI",organization:"IBPS",category:"Banking",vacancies:"Notification-wise",minAge:20,maxAge:28,qualifications:"Graduate degree",categories:["General","OBC","SC","ST"],examDate:"10–11 October 2026",lastDate:"Applications: 01–28 August 2026",officialUrl:"https://ibps.in",salary:"Bank clerical scale"},
{slug:"rrb-ntpc-2026",name:"RRB NTPC Graduate 2026",organization:"Railway Recruitment Boards",category:"Railway",vacancies:"3,477 tentative",minAge:0,maxAge:100,qualifications:"Graduate degree; final eligibility is controlled by the detailed CEN 06/2026",categories:["General","OBC","SC","ST","EWS","PwBD"],examDate:"To be announced",lastDate:"Applications tentatively 08 October–06 November 2026 (11:59 PM)",officialUrl:"https://rrb.indianrailways.gov.in/",salary:"Pay Level 5–6",status:"cycle",dataStatus:"official-verified",lastVerified:"2026-10-02",sourceUrl:"https://rrb.indianrailways.gov.in/",notificationUrl:"https://rrb.indianrailways.gov.in/",applyUrl:"https://www.rrbapply.gov.in/",applicationStatus:"upcoming",description:"Current RRB NTPC Graduate 2026 cycle under CEN 06/2026. RRB has issued an indicative notice for 3,477 tentative vacancies; applications are tentatively scheduled from 08 October to 06 November 2026. The detailed CEN controls final eligibility, post-wise vacancies, fees and selection conditions."},
{slug:"ctet-2026",name:"CTET 2026",organization:"CBSE",category:"Teaching",vacancies:"Eligibility test",minAge:18,maxAge:60,qualifications:"D.El.Ed/B.Ed or prescribed qualification",categories:["General","OBC","SC","ST"],examDate:"See latest official notification",lastDate:"See latest official notification",officialUrl:"https://ctet.nic.in",salary:"Depends on recruiting authority"},
{slug:"nda-ii-2026",name:"NDA II 2026",organization:"UPSC",category:"Defence",vacancies:"Notification-wise",minAge:16,maxAge:19,qualifications:"12th pass; stream requirements vary",categories:["General","OBC","SC","ST"],examDate:"2026-09-13",lastDate:"2026-06-09",officialUrl:"https://upsc.gov.in",salary:"Defence officer pay matrix"},
{slug:"cds-ii-2026",name:"CDS II 2026",organization:"UPSC",category:"Defence",vacancies:"451 notified",minAge:19,maxAge:25,qualifications:"Bachelor’s degree; academy-specific subject requirements apply",categories:["General","OBC","SC","ST","EWS"],examDate:"13 September 2026",lastDate:"Application closed · 11 June 2026, 6:00 PM",officialUrl:"https://upsc.gov.in",salary:"Level 10 ₹56,100–₹1,77,500 + applicable MSP",status:"cycle",dataStatus:"official-verified",lastVerified:"2026-09-27",sourceUrl:"https://www.upsc.gov.in/examinations/Combined%20Defence%20Services%20Examination%20%28II%29%2C%202026",notificationUrl:"https://www.upsc.gov.in/examinations/Combined%20Defence%20Services%20Examination%20%28II%29%2C%202026",description:"Official CDS II 2026 cycle. UPSC published the notification on 20 May 2026; the written examination was held on 13 September 2026 and applications closed on 11 June 2026. The UPSC examination page is the controlling source."},
{slug:"neet-ug-2026",name:"NEET UG 2026",organization:"NTA",category:"Medical",vacancies:"Admission test",minAge:17,maxAge:60,qualifications:"12th with PCB/English or prescribed equivalent",categories:["General","OBC","SC","ST"],examDate:"2026-05-03",lastDate:"2026-03-01",officialUrl:"https://neet.nta.nic.in",salary:"Not applicable; entrance examination",lifecycleSourceHosts:["neet.nta.nic.in","nta.ac.in","mcc.nic.in"],lifecycleKeywords:["neet","ug","counselling","allotment","seat"]},
{slug:"ugc-net-2026",name:"UGC NET 2026",organization:"NTA/UGC",category:"Teaching",vacancies:"Eligibility test",minAge:0,maxAge:100,qualifications:"Master's degree with prescribed marks",categories:["General","OBC","SC","ST"],examDate:"14–19 December 2026 (tentative NTA calendar)",lastDate:"Application dates: see latest NTA notice",officialUrl:"https://ugcnet.nta.nic.in",salary:"Depends on post/institution"},
{slug:"upsc-capf-2026",name:"UPSC CAPF Assistant Commandants",organization:"UPSC",category:"Defence",vacancies:"Notification-wise",minAge:20,maxAge:25,qualifications:"Graduate degree",categories:["General","OBC","SC","ST"],examDate:"2026-07-19",lastDate:"2026-06-09",officialUrl:"https://upsc.gov.in",salary:"CAPF officer pay matrix"},
{slug:"sbi-po-2026",name:"SBI Probationary Officer",organization:"State Bank of India",category:"Banking",vacancies:"Notification-wise",minAge:21,maxAge:30,qualifications:"Graduate degree",categories:["General","OBC","SC","ST"],examDate:"2026-08-01",lastDate:"2026-07-01",officialUrl:"https://sbi.co.in/web/careers",salary:"Officer scale"},
{slug:"ssc-chsl-2026",name:"SSC CHSL 2026",organization:"SSC",category:"Central Government",vacancies:"2,536 tentative",minAge:18,maxAge:27,qualifications:"12th pass",categories:["General","OBC","SC","ST"],examDate:"30 November–31 December 2026",lastDate:"Applications: 07 September–07 October 2026 (11:00 PM)",officialUrl:"https://ssc.gov.in",salary:"Pay Level 2–5"},
{slug:"ssc-mts-2026",name:"SSC MTS 2026",organization:"SSC",category:"Central Government",vacancies:"Notification-wise",minAge:18,maxAge:27,qualifications:"10th pass",categories:["General","OBC","SC","ST"],examDate:"See latest official notification",lastDate:"See latest official notification",officialUrl:"https://ssc.gov.in",salary:"Pay Level 1"},
{slug:"rrb-group-d-2026",name:"RRB Group D",organization:"Railway Recruitment Boards",category:"Railway",vacancies:"Level-1 posts under CEN 09/2025",minAge:18,maxAge:33,qualifications:"10th/ITI as prescribed",categories:["General","OBC","SC","ST"],examDate:"03 August–25 August 2026",lastDate:"Applications: 31 January–02 March 2026",officialUrl:"https://indianrailways.gov.in",salary:"Pay Level 1"},
{slug:"up-police-2026",name:"UP Police Recruitment",organization:"UPPRPB",category:"Police",vacancies:"Notification-wise",minAge:18,maxAge:28,qualifications:"10th/12th/Graduate depending on post",categories:["General","OBC","SC","ST"],examDate:"See latest official notification",lastDate:"See latest official notification",officialUrl:"https://uppbpb.gov.in",salary:"Post-wise state pay matrix"},
{slug:"bihar-police-2026",name:"Bihar Police Recruitment",organization:"CSBC/BPSSC",category:"Police",vacancies:"Notification-wise",minAge:18,maxAge:30,qualifications:"Post-wise qualification",categories:["General","OBC","SC","ST"],examDate:"See latest official notification",lastDate:"See latest official notification",officialUrl:"https://csbc.bihar.gov.in",salary:"Post-wise state pay matrix"},
{slug:"jharkhand-psc-2026",name:"JPSC Combined Civil Services",organization:"JPSC",category:"State PSC",vacancies:"Notification-wise",minAge:21,maxAge:35,qualifications:"Graduate degree",categories:["General","OBC","SC","ST"],examDate:"PT: 08 March 2026 · Mains: 02–04 May 2026 · Interviews: 16–19 June 2026",lastDate:"Application closed · current cycle dates completed",officialUrl:"https://jpsc.gov.in",salary:"Jharkhand state pay matrix"},
{slug:"neet-pg-2026",name:"NEET PG 2026",organization:"NBEMS",category:"Medical",vacancies:"Admission test",minAge:0,maxAge:100,qualifications:"MBBS + internship as prescribed",categories:["General","OBC","SC","ST"],examDate:"See latest official notification",lastDate:"See latest official notification",officialUrl:"https://natboard.edu.in",salary:"Not applicable; entrance examination"}];;

const familySeeds:Array<[string,string,string,string,string,string]>=[["upsc-ifs","Indian Forest Service Examination (IFoS)","UPSC","Civil Services","Graduate (specified subjects)","upsc.gov.in"],["upsc-ese","Engineering Services Examination (ESE/IES)","UPSC","Engineering","Engineering degree","upsc.gov.in"],["upsc-cms","Combined Medical Services Examination (CMS)","UPSC","Medical","MBBS","upsc.gov.in"],["upsc-ies-iss","Indian Economic Service / Indian Statistical Service","UPSC","Civil Services","Postgraduate / Statistics qualification as prescribed","upsc.gov.in"],["upsc-geoscientist","Combined Geo-Scientist Examination","UPSC","Engineering","Relevant master's degree","upsc.gov.in"],["upsc-epfo","EPFO recruitment examinations","UPSC","Central Government","Post-specific qualification","upsc.gov.in"],["upsc-ora","UPSC Recruitment / ORA Posts","UPSC","Central Government","Post-specific qualification","upsc.gov.in"],["ssc-cpo","SSC Sub-Inspector in Delhi Police & CAPFs","SSC","Police","Graduate degree","ssc.gov.in"],["ssc-je","SSC Junior Engineer","SSC","Engineering","Diploma / Engineering degree as prescribed","ssc.gov.in"],["ssc-stenographer","SSC Stenographer Grade C & D","SSC","Central Government","12th pass","ssc.gov.in"],["ssc-jht","SSC Junior Hindi Translator","SSC","Central Government","Master's degree / language qualification","ssc.gov.in"],["ssc-selection-post","SSC Selection Post","SSC","Central Government","10th / 12th / Graduate depending on post","ssc.gov.in"],["ssc-gd","SSC GD Constable","SSC","Defence","10th pass","ssc.gov.in"],["rrb-alp","RRB Assistant Loco Pilot","Railway","Railway","10th + ITI / Diploma / Degree as prescribed","indianrailways.gov.in"],["rrb-technician","RRB Technician","Railway","Railway","10th + ITI / Diploma / Degree as prescribed","indianrailways.gov.in"],["rrb-je","RRB Junior Engineer","Railway","Railway","Diploma / Engineering degree","indianrailways.gov.in"],["rrb-paramedical","RRB Paramedical Categories","Railway","Railway","Post-specific medical qualification","indianrailways.gov.in"],["rrb-ntpc-ug","RRB NTPC Undergraduate","Railway","Railway","12th pass","indianrailways.gov.in"],["rrb-rpf-si","RPF Sub-Inspector","Railway","Defence","Graduate degree","rpf.indianrailways.gov.in"],["rrb-rpf-constable","RPF Constable","Railway","Defence","10th pass","rpf.indianrailways.gov.in"],["ibps-rrb-office-assistant","IBPS RRB Office Assistant","IBPS","Banking","Graduate degree","ibps.in"],["ibps-rrb-officer","IBPS RRB Officer Scale I/II/III","IBPS","Banking","Graduate / professional qualification by scale","ibps.in"],["ibps-so","IBPS Specialist Officer","IBPS","Banking","Relevant professional degree","ibps.in"],["sbi-clerk","SBI Junior Associate","SBI","Banking","Graduate degree","sbi.co.in/web/careers"],["sbi-so","SBI Specialist Cadre Officer","SBI","Banking","Relevant professional qualification","sbi.co.in/web/careers"],["rbi-grade-b","RBI Grade B","RBI","Banking","Graduate / postgraduate as stream requires","rbi.org.in"],["rbi-assistant","RBI Assistant","RBI","Banking","Graduate degree","rbi.org.in"],["nabard-grade-a","NABARD Grade A","NABARD","Banking","Graduate / postgraduate by stream","nabard.org"],["sebi-grade-a","SEBI Grade A","SEBI","Banking","Relevant degree / professional qualification","sebi.gov.in"],["lic-aao","LIC Assistant Administrative Officer","LIC","Banking","Graduate / professional qualification","licindia.in"],["niacl-ao","NIACL Administrative Officer","NIACL","Banking","Graduate / professional qualification","newindia.co.in"],["afcat","AFCAT","Indian Air Force","Defence","12th + graduation as branch requires","afcat.cdac.in"],["agniveer-airforce","Agniveervayu","Indian Air Force","Defence","10th / 12th / diploma as notified","agnipathvayu.cdac.in"],["agniveer-army","Agniveer Recruitment","Indian Army","Defence","10th / 12th / ITI as notified","joinindianarmy.nic.in"],["agniveer-navy","Agniveer Navy","Indian Navy","Defence","10th / 12th as notified","joinindiannavy.gov.in"],["coast-guard","Indian Coast Guard Recruitment","Indian Coast Guard","Defence","10th / 12th / diploma / degree by post","joinindiancoastguard.cdac.in"],["csir-net","CSIR UGC NET","NTA/CSIR","Teaching","Relevant postgraduate qualification","csirnet.nta.ac.in"],["neet-mds","NEET MDS","NBEMS","Medical","BDS + internship as prescribed","natboard.edu.in"],["inicet","INI-CET","AIIMS","Medical","MBBS + eligibility as prescribed","aiimsexams.ac.in"],["gate","GATE","IITs","Engineering","Degree / final-year eligibility as notified","gate2027.iitr.ac.in"],["jpsc-forest","JPSC Forest / allied recruitment","JPSC","State PSC","Post-specific qualification","jpsc.gov.in"],["jssc-cgl","JSSC Combined Graduate Level","JSSC","State Government","Graduate degree","jssc.jharkhand.gov.in"],["jssc-inter","JSSC Intermediate Level","JSSC","State Government","12th pass","jssc.jharkhand.gov.in"],["jssc-matric","JSSC Matric Level","JSSC","State Government","10th pass","jssc.jharkhand.gov.in"],["bssc-cgl","BSSC Combined Graduate Level","BSSC","State Government","Graduate degree","bssc.bihar.gov.in"],["bpsc","BPSC Combined Competitive Examination","BPSC","State PSC","Graduate degree","bpsc.bih.nic.in"],["uppsc","UPPSC Combined State / Upper Subordinate Services","UPPSC","State PSC","Graduate degree","uppsc.up.nic.in"],["mppsc","MPPSC State Service Examination","MPPSC","State PSC","Graduate degree","mppsc.mp.gov.in"],["rpsc-ras","RPSC Rajasthan Administrative Service","RPSC","State PSC","Graduate degree","rpsc.rajasthan.gov.in"],["hpsc-hcs","HPSC Haryana Civil Services","HPSC","State PSC","Graduate degree","hpsc.gov.in"],["mpsc","MPSC State Services","MPSC","State PSC","Graduate degree","mpsc.gov.in"],["gpsc","GPSC Class I/II Services","GPSC","State PSC","Graduate degree","gpsc.gujarat.gov.in"],["appsc","APPSC Group I/II","APPSC","State PSC","Graduate / post-specific","psc.ap.gov.in"],["tspsc","TGPSC Group examinations","TGPSC","State PSC","Post-specific qualification","tspsc.gov.in"],["kpsc","KPSC Group A/B & other recruitment","KPSC","State PSC","Post-specific qualification","kpsc.kar.nic.in"],["tnpsc-group1","TNPSC Group I","TNPSC","State PSC","Graduate degree","tnpsc.gov.in"],["tnpsc-group2","TNPSC Group II/IIA","TNPSC","State Government","Graduate degree","tnpsc.gov.in"],["wbcs","WBPSC WBCS","WBPSC","State PSC","Graduate degree","psc.wb.gov.in"],["odisha-ocs","OPSC Odisha Civil Services","OPSC","State PSC","Graduate degree","opsc.gov.in"],["kerala-psc","Kerala PSC","Kerala PSC","State PSC","Post-specific qualification","keralapsc.gov.in"],["india-post-gds","India Post Gramin Dak Sevak","India Post","Central Government","10th pass + local language as notified","indiapostgdsonline.gov.in"],["india-post-pa-sa","India Post Postal Assistant / Sorting Assistant","India Post","Central Government","Graduate / post-specific","indiapost.gov.in"],["fci","Food Corporation of India Recruitment","FCI","Central Government","Post-specific qualification","fci.gov.in"],["esic","ESIC Recruitment","ESIC","Central Government","Post-specific qualification","esic.gov.in"],["epfo","EPFO Recruitment","EPFO","Central Government","Post-specific qualification","epfindia.gov.in"],["aiims","AIIMS Recruitment","AIIMS","Medical","Post-specific medical qualification","aiimsexams.ac.in"],["dsssb","DSSSB Recruitment","DSSSB","State Government","Post-specific qualification","dsssb.delhi.gov.in"],["delhi-police","Delhi Police Recruitment","Delhi Police/SSC","Police","10th / 12th / Graduate by post","delhipolice.gov.in"],["psu-recruitment","PSU Recruitment through GATE / Direct","PSUs","PSU","Engineering / professional qualification","gate2027.iitr.ac.in"]];

const familyExams:Exam[]=familySeeds.map(([slug,name,organization,category,qualifications,domain])=>({
 slug:"family-"+slug,name,organization,category,vacancies:"Notification-wise",minAge:0,maxAge:100,
 qualifications,categories:["General","OBC","SC","ST","EWS","PwBD"],examDate:"See latest official notification",
 lastDate:"See latest official notification",officialUrl:"https://"+domain,salary:"Post / pay level varies by recruitment",
 status:"family",description:"Reference guide for "+name+". Current vacancies, dates, eligibility, fees and selection stages must be verified from the latest official notification."
}));

const hostOf=(value:string)=>{try{return new URL(value).hostname.replace(/^www\./,"").toLowerCase()}catch{return ""}};
const sameAuthority=(a:string,b:string)=>{const x=hostOf(a),y=hostOf(b);return !!x&&!!y&&(x===y||x.endsWith("."+y)||y.endsWith("."+x))};
const sourceIdentityMatches=(sourceTitle:string|undefined, examName:string)=>{
 if(!sourceTitle)return true;
 const title=sourceTitle.toLowerCase().replace(/[^a-z0-9]+/g," ");
 const tokens=examName.toLowerCase().replace(/[^a-z0-9]+/g," ").split(" ").filter(t=>t.length>=4&&!/^20\d{2}$/.test(t)&&!["examination","examination","recruitment","examination"].includes(t));
 return tokens.some(t=>title.includes(t));
};

const autoCurrentCycles:Exam[]=Object.values(autoExamData)
 .filter(o=>{
   const verifiedAt=Date.parse(String(o.lastVerified||"")+"T23:59:59Z");
   const recentlyVerified=Number.isFinite(verifiedAt)&&(Date.now()-verifiedAt)<=72*60*60*1000;
   if(!(o.familySlug&&o.cycleSlug&&o.cycleYear&&o.confidence==="high"&&o.evidenceCount>=2&&!o.stale&&o.refreshedThisCycle===true&&recentlyVerified)) return false;
   const family=familyExams.find(f=>f.slug===o.familySlug);
   return !!family && sameAuthority(o.sourceUrl,family.officialUrl) && sourceIdentityMatches(o.sourceTitle,family.name);
 })
 .map(o=>{
   const family=familyExams.find(f=>f.slug===o.familySlug);
   if(!family) return null;
   const dateText=[o.applicationDates,o.lastDate,o.correctionDates?("Correction: "+o.correctionDates):""].filter(Boolean).join(" · ");
   return {
     ...family,
     slug:o.cycleSlug!,
     name:o.name||family.name+" "+o.cycleYear,
     status:"cycle" as const,
     dataStatus:(o.dataCertainty==="confirmed"?"official-verified":"official-calendar") as "official-verified"|"official-calendar",
     dataCertainty:o.dataCertainty,
     lastVerified:o.lastVerified,
     sourceUrl:o.sourceUrl,
     notificationUrl:o.notificationUrl,
     applyUrl:o.notificationUrl,
     applicationStatus:o.applicationStatus||"unknown",
     vacancies:o.vacancies||"See official notification",
     minAge:typeof o.minAge==="number"?o.minAge:family.minAge,
     maxAge:typeof o.maxAge==="number"?o.maxAge:family.maxAge,
     examDate:o.examDate||"See official notification",
     lastDate:dateText||"See official notification",
     description:"Current cycle generated automatically from a high-confidence official notice. The original authority notice remains controlling."
   } as Exam;
 })
 .filter((e):e is Exam=>Boolean(e));

const cycleWithIntegrity=cycleExams.filter(e=>e.slug!=="ssc-cgl-2026" && e.slug!=="cds-ii-2026").map(e=>({...e,status:"cycle" as const,dataStatus:"official-calendar" as const,lastVerified:e.lastVerified||"2026-10-04",sourceUrl:e.sourceUrl||e.officialUrl,description:e.description||"Current-year cycle reference. The registered official source is controlling; fields not supported by a fresh official notice are shown as calendar/reference data, not as live verified facts."}));
const verifiedCurrent:Exam[]=[{
 slug:"ssc-cgl-2026",name:"SSC CGL 2026",organization:"Staff Selection Commission",category:"Central Government",
 vacancies:"10,731 tentative (as on 24 September 2026)",minAge:18,maxAge:32,
 qualifications:"Bachelor's degree for most posts; post-specific conditions apply",
 categories:["General","OBC","SC","ST","EWS","PwBD"],
 examDate:"Tier-I: 30 September–30 October 2026",
 lastDate:"Application closed · 25 June 2026; correction 01–03 July 2026",
 officialUrl:"https://ssc.gov.in",
 salary:"Pay Level 4–8, post-wise",
 status:"cycle",dataStatus:"official-verified",lastVerified:"2026-09-27",
 sourceUrl:"https://ssc.gov.in/",
 notificationUrl:"https://ssc.gov.in/",
 applyUrl:"https://ssc.gov.in/",
 description:"Current SSC CGL 2026 cycle. SSC published a tentative vacancy statement of 10,731 posts as on 24 September 2026. Tier-I is scheduled from 30 September to 30 October 2026. The official notification and later SSC notices remain controlling."
},
{
 slug:"upsc-ese-2027",name:"UPSC Engineering Services (Preliminary) Examination 2027",organization:"UPSC",category:"Engineering",
 vacancies:"See official notification",minAge:21,maxAge:30,qualifications:"Engineering degree / prescribed qualification",
 categories:["General","OBC","SC","ST","EWS","PwBD"],examDate:"31 January 2027",lastDate:"06 October 2026 · 6:00 PM",
 officialUrl:"https://www.upsc.gov.in/examinations/Engineering%20Services%20%28Preliminary%29%20Examination%2C%202027",
 salary:"Pay level varies by service/post",status:"cycle",dataStatus:"official-verified",lastVerified:"2026-09-27",
 sourceUrl:"https://www.upsc.gov.in/exams-related-info/exam-notification",notificationUrl:"https://www.upsc.gov.in/exams-related-info/exam-notification",
 applyUrl:"https://upsconline.nic.in",description:"Current UPSC notification verified against the official examination-notification page. Check the PDF for branch-wise vacancies, fee, age rules and other conditions."
},
{
 slug:"cds-ii-2026",name:"CDS II 2026",organization:"UPSC",category:"Defence",
 vacancies:"451 notified",minAge:19,maxAge:25,qualifications:"Bachelor’s degree; academy-specific subject requirements apply",
 categories:["General","OBC","SC","ST","EWS"],examDate:"13 September 2026",lastDate:"Application closed · 11 June 2026, 6:00 PM",
 officialUrl:"https://upsc.gov.in",salary:"Level 10 ₹56,100–₹1,77,500 + applicable MSP",status:"cycle",dataStatus:"official-verified",lastVerified:"2026-09-27",
 sourceUrl:"https://www.upsc.gov.in/examinations/Combined%20Defence%20Services%20Examination%20%28II%29%2C%202026",notificationUrl:"https://www.upsc.gov.in/examinations/Combined%20Defence%20Services%20Examination%20%28II%29%2C%202026",
 description:"Official CDS II 2026 cycle. UPSC published the notification on 20 May 2026; the written examination was held on 13 September 2026 and applications closed on 11 June 2026. The UPSC examination page is the controlling source."
}];

const applyAutoExamData=(e:Exam):Exam=>{
 const o=autoExamData[e.slug]; if(!o) return e;
 const currentYear=new Date().getUTCFullYear();
 // Historical auto snapshots must never overwrite a current/manual record.
 if(typeof o.cycleYear==="number" && o.cycleYear<currentYear) return e;
 if(o.sourceUrl && !sameAuthority(o.sourceUrl,e.officialUrl)) return e;
 if(!sourceIdentityMatches(o.sourceTitle,e.name)) return e;
 const hasCoreNoticeFact=!!(o.examDate||o.applicationDates||o.lastDate||o.vacancies);
 const verifiedAt=Date.parse(String(o.lastVerified||"")+"T23:59:59Z");
 const recentlyVerified=Number.isFinite(verifiedAt)&&(Date.now()-verifiedAt)<=72*60*60*1000;
 const verified=o.confidence==="high" && o.evidenceCount>=2 && hasCoreNoticeFact && !o.stale && o.refreshedThisCycle===true && recentlyVerified;
 if(!verified) return e;
 return {
  ...e,
  ...(o.vacancies?{vacancies:o.vacancies}:{}),
  ...(typeof o.minAge==="number"?{minAge:o.minAge}:{}),
  ...(typeof o.maxAge==="number"?{maxAge:o.maxAge}:{}),
  ...(o.examDate?{examDate:o.examDate}:{}),
  ...(o.applicationDates||o.lastDate||o.correctionDates?{lastDate:[o.applicationDates,o.lastDate,o.correctionDates?("Correction: "+o.correctionDates):""].filter(Boolean).join(" · ")}:{}),
  notificationUrl:o.notificationUrl,
  sourceUrl:o.sourceUrl,
  lastVerified:o.lastVerified,
  dataStatus:verified?(o.dataCertainty==="confirmed"?"official-verified":"official-calendar"):(e.dataStatus==="official-verified"?"official-verified":"official-calendar"),
  dataCertainty:verified?o.dataCertainty:e.dataCertainty,
  applicationStatus:verified?(o.applicationStatus||e.applicationStatus||"unknown"):e.applicationStatus,
  description:"Current cycle data automatically refreshed from a high-confidence official notice on "+o.lastVerified+". The authority notice remains the controlling source; older cycle values are not carried forward.",
 };
};
const allExamRecords=[...currentExamOverrides,...verifiedCurrent,...autoCurrentCycles,...cycleWithIntegrity,...familyExams.map(e=>({...e,dataStatus:"reference-family" as const,lastVerified:"2026-10-02",sourceUrl:e.officialUrl}))];
const dedupedExamRecords=allExamRecords.filter((exam,index,all)=>all.findIndex(x=>x.slug===exam.slug)===index);
const STATIC_SOURCE_BY_ORG:Record<string,string>={
 "Staff Selection Commission":"ssc","SSC":"ssc","UPSC":"upsc","IBPS":"ibps","National Testing Agency":"nta","NTA":"nta",
 "CBSE":"ctet","State Bank of India":"sbi","Reserve Bank of India":"rbi",
 "Indian Railways / RRB":"railways","Railway Recruitment Boards":"railways",
 "LIC":"lic","EPFO":"epfo","ISRO":"isro","DRDO":"drdo","AIIMS":"aiims","ESIC":"esic"
};
const staticVerifiedSourceFresh=(e:Exam)=>{
 if(e.dataStatus!=="official-verified")return true;
 const verifiedAt=Date.parse(String(e.lastVerified||"")+"T23:59:59Z");
 if(!Number.isFinite(verifiedAt)||(Date.now()-verifiedAt)>72*60*60*1000)return false;
 if(e.description?.startsWith("Current cycle generated automatically"))return true;
 const sourceId=STATIC_SOURCE_BY_ORG[e.organization];
 if(!sourceId)return false;
 const source=sourceStatuses[sourceId];
 if(!source||!source.ok||source.health==="unreachable"||!source.lastChecked)return false;
 const checked=Date.parse(source.lastChecked+"T23:59:59Z");
 return Number.isFinite(checked) && (Date.now()-checked)<=3*86400000;
};
export const exams:Exam[]=dedupedExamRecords.map(e=>{
 const gated=staticVerifiedSourceFresh(e)?e:{
   ...e,
   dataStatus:e.status==="cycle"?"official-calendar":e.dataStatus,
   description:e.status==="cycle"
     ?"Official source is not currently healthy/fresh enough for a live verification badge. Check the authority notice before applying."
     :e.description
 };
 const applied=applyAutoExamData(gated);
 const lifecycleStatus=inferExamLifecycle(applied,autoNotifications);
 const completedCycle=["cycle-closed","historical","exam-completed","result-declared"].includes(lifecycleStatus);
 return {...applied,...(completedCycle?{dataStatus:"historical-reference" as const}:{}),lifecycleStatus};
});
