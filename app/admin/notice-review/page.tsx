"use client";

import { useState } from "react";

type Notice = {
  id: string; title: string; canonical_url: string; notice_type: string;
  confidence: number; document_sha256: string; extracted_facts: Record<string, string>;
  notice_evidence?: {id:string;field_name:string;field_value:string;source_url:string;page_number:number|null;snippet:string;extraction_method:string;confidence:number}[];
  review_reason?: string | null;
};
type Item = { id: string; priority: string; reason: string; state: string; created_at: string; official_notices: Notice | Notice[] | null };
type Source = { id:string; organization:string; region:string; primary_url:string; health:string; last_checked_at:string|null; last_success_at:string|null; consecutive_failures:number; last_error:string|null };

export default function NoticeReviewPage() {
  const [secret, setSecret] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [sources, setSources] = useState<Source[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState<Record<string, string>>({});
  const [ready, setReady] = useState(false);

  async function load() {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/internal/notice-review", { headers: { Authorization: `Bearer ${secret}` }, cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load review queue.");
      setItems(data.items || []); setSources(data.sources || []); setReady(true);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }

  async function decide(item: Item, decision: "approve" | "reject") {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/internal/notice-review", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
        body: JSON.stringify({ reviewId: item.id, decision, note: note[item.id] || "" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Review action failed.");
      setItems(current => current.filter(x => x.id !== item.id));
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }

  return <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 sm:px-8">
    <div className="mx-auto max-w-5xl">
      <a href="/" className="text-sm font-semibold text-emerald-700">← SarkariPrep</a>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Internal operations</p><h1 className="mt-2 text-3xl font-bold">Official notice review</h1><p className="mt-2 text-sm text-slate-600">Check the original authority notice and evidence before approving publication.</p></div>
        <span className="rounded-full bg-white px-4 py-2 text-sm font-semibold shadow-sm">{items.length} pending</span>
      </div>
      <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <label className="block text-sm font-semibold" htmlFor="review-secret">Review access key</label>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input id="review-secret" type="password" autoComplete="off" value={secret} onChange={e=>setSecret(e.target.value)} placeholder="Enter NOTICE_REVIEW_SECRET" className="min-w-0 flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-emerald-600" />
          <button onClick={load} disabled={!secret || loading} className="rounded-xl bg-emerald-800 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{loading ? "Loading…" : "Load review queue"}</button>
        </div>
        <p className="mt-2 text-xs text-slate-500">The key is held only in this page's memory and sent to the protected server route over HTTPS.</p>
      </section>
      {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
      {ready && <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold">Official source registry</h2><span className="text-xs text-slate-500">{sources.length} registered sources</span></div><div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4"><div className="rounded-xl bg-emerald-50 p-3"><p className="text-xs text-emerald-800">Healthy</p><p className="text-2xl font-bold">{sources.filter(x=>x.health==="healthy").length}</p></div><div className="rounded-xl bg-amber-50 p-3"><p className="text-xs text-amber-800">Degraded</p><p className="text-2xl font-bold">{sources.filter(x=>x.health==="degraded").length}</p></div><div className="rounded-xl bg-red-50 p-3"><p className="text-xs text-red-800">Unreachable</p><p className="text-2xl font-bold">{sources.filter(x=>x.health==="unreachable").length}</p></div><div className="rounded-xl bg-slate-100 p-3"><p className="text-xs text-slate-600">Unknown</p><p className="text-2xl font-bold">{sources.filter(x=>x.health==="unknown").length}</p></div></div><div className="mt-4 max-h-[420px] overflow-auto"><table className="w-full min-w-[620px] text-left text-xs"><thead className="sticky top-0 bg-slate-100 text-slate-600"><tr><th className="p-3">Source</th><th className="p-3">Region</th><th className="p-3">Health</th><th className="p-3">Last checked</th><th className="p-3">Failures</th></tr></thead><tbody>{sources.map(x=><tr key={x.id} className="border-t border-slate-100"><td className="p-3"><a href={x.primary_url} target="_blank" rel="noreferrer" className="font-semibold text-blue-700 underline">{x.organization}</a></td><td className="p-3">{x.region}</td><td className="p-3"><span className="rounded-full bg-slate-100 px-2 py-1">{x.health}</span></td><td className="p-3">{x.last_checked_at ? new Date(x.last_checked_at).toLocaleString("en-IN") : "Not scanned"}</td><td className="p-3">{x.consecutive_failures}</td></tr>)}</tbody></table></div></section>}
      {ready && items.length === 0 && <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-600">No pending exceptions. The review queue is clear.</div>}
      <div className="mt-6 space-y-4">
        {items.map(item => {
          const n = Array.isArray(item.official_notices) ? item.official_notices[0] : item.official_notices;
          if (!n) return null;
          return <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">{item.priority} priority</span><span className="text-xs text-slate-500">Confidence: {Math.round(Number(n.confidence || 0)*100)}%</span><span className="text-xs text-slate-500">{new Date(item.created_at).toLocaleString("en-IN")}</span></div>
            <h2 className="mt-3 text-lg font-bold">{n.title}</h2>
            <a href={n.canonical_url} target="_blank" rel="noreferrer" className="mt-2 inline-block break-all text-sm font-medium text-blue-700 underline">Open original official notice ↗</a>
            <p className="mt-3 text-sm text-slate-700">{item.reason || n.review_reason}</p>
            <div className="mt-4 rounded-xl bg-slate-50 p-4"><h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">Extracted facts</h3>
              {Object.keys(n.extracted_facts || {}).length ? <dl className="mt-2 grid gap-2 sm:grid-cols-2">{Object.entries(n.extracted_facts || {}).map(([k,v])=><div key={k}><dt className="text-xs text-slate-500">{k.replaceAll("_"," ")}</dt><dd className="text-sm font-semibold">{v}</dd></div>)}</dl> : <p className="mt-2 text-sm text-slate-500">No structured facts extracted.</p>}
              <p className="mt-3 break-all text-[11px] text-slate-500">Document SHA-256: {n.document_sha256 || "not available"}</p>
              <div className="mt-4 border-t border-slate-200 pt-3"><h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">Source evidence ({n.notice_evidence?.length || 0})</h3>
                {(n.notice_evidence || []).length ? <div className="mt-2 space-y-2">{n.notice_evidence!.map(ev=><div key={ev.id} className="rounded-lg border border-slate-200 bg-white p-3"><p className="text-xs font-bold">{ev.field_name.replaceAll("_"," ")}: {ev.field_value}</p><p className="mt-1 text-xs text-slate-700">{ev.snippet}</p><p className="mt-1 text-[11px] text-slate-500">Page {ev.page_number || "N/A"} · {ev.extraction_method} · {Math.round(Number(ev.confidence || 0)*100)}% confidence</p><a href={ev.source_url} target="_blank" rel="noreferrer" className="mt-1 inline-block break-all text-[11px] text-blue-700 underline">Open evidence source</a></div>)}</div> : <p className="mt-2 text-sm text-amber-700">No extracted evidence is available. This notice cannot be approved until source evidence is captured.</p>}
              </div>
            </div>
            <label className="mt-4 block text-sm font-semibold">Reviewer note</label>
            <textarea value={note[item.id] || ""} onChange={e=>setNote(x=>({...x,[item.id]:e.target.value}))} rows={2} placeholder="Record why this notice is approved or rejected…" className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600" />
            <div className="mt-4 flex flex-wrap gap-2"><button disabled={loading} onClick={()=>decide(item,"approve")} className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">Approve & publish</button><button disabled={loading} onClick={()=>decide(item,"reject")} className="rounded-xl border border-red-300 px-4 py-2.5 text-sm font-bold text-red-700 disabled:opacity-50">Reject notice</button></div>
          </article>;
        })}
      </div>
    </div>
  </main>;
}
