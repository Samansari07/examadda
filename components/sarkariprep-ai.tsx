"use client";

import { useState, type FormEvent } from "react";

type Message = { role: "user" | "assistant"; content: string; citations?: string[] };

export default function SarkariPrepAI() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: "Namaste! Main SarkariPrep AI hoon. Aap eligibility, exam syllabus, government vacancies aur official notifications ke baare mein pooch sakte hain. Main current information ke liye official sources check karne ki koshish karunga." },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = input.trim();
    if (!question || loading) return;
    const next = [...messages, { role: "user" as const, content: question }];
    setMessages(next);
    setInput("");
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-9).map(({ role, content }) => ({ role, content })) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "AI assistant abhi available nahi hai.");
      setMessages((current) => [...current, { role: "assistant", content: data.answer, citations: data.citations || [] }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const shell: React.CSSProperties = {
    position: "fixed", right: "max(18px, env(safe-area-inset-right))", bottom: "max(18px, env(safe-area-inset-bottom))",
    zIndex: 1000, fontFamily: "inherit",
  };
  const panel: React.CSSProperties = {
    width: "min(390px, calc(100vw - 28px))", height: "min(590px, calc(100dvh - 110px))",
    display: "flex", flexDirection: "column", overflow: "hidden", marginBottom: 12,
    border: "1px solid #dbe5df", borderRadius: 20, background: "#fff",
    boxShadow: "0 20px 70px rgba(10,30,20,.22)", color: "#15271e",
  };
  return (
    <div style={shell}>
      {open && (
        <section aria-label="SarkariPrep AI chat" style={panel}>
          <header style={{ padding: "15px 17px", background: "#102b20", color: "white", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 15 }}>SarkariPrep AI</div>
              <div style={{ fontSize: 11, opacity: .8, marginTop: 3 }}>Official-source-first exam assistant</div>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close chat" style={{ color: "white", background: "transparent", border: 0, fontSize: 23, cursor: "pointer" }}>×</button>
          </header>
          <div aria-live="polite" style={{ flex: 1, overflowY: "auto", padding: 14, background: "#f6f9f7" }}>
            {messages.map((message, index) => (
              <div key={index} style={{ display: "flex", justifyContent: message.role === "user" ? "flex-end" : "flex-start", marginBottom: 12 }}>
                <div style={{ maxWidth: "88%", padding: "10px 12px", borderRadius: 14, background: message.role === "user" ? "#dff2e5" : "#fff", border: "1px solid #e1e9e4", fontSize: 13, lineHeight: 1.55, whiteSpace: "pre-wrap" }}>
                  {message.content}
                  {!!message.citations?.length && (
                    <div style={{ borderTop: "1px solid #e7eee9", marginTop: 9, paddingTop: 7 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, marginBottom: 4 }}>Sources</div>
                      {message.citations.slice(0, 5).map((url) => (
                        <a key={url} href={url} target="_blank" rel="noreferrer" style={{ display: "block", color: "#176b43", fontSize: 11, overflowWrap: "anywhere", marginTop: 3 }}>{url}</a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && <div style={{ fontSize: 12, color: "#52645a", padding: 8 }}>Official sources check kar raha hoon…</div>}
          </div>
          {error && <div role="alert" style={{ color: "#a32929", fontSize: 12, padding: "6px 14px" }}>{error}</div>}
          <form onSubmit={send} style={{ display: "flex", gap: 8, padding: 12, borderTop: "1px solid #e3ebe6", background: "white" }}>
            <input value={input} onChange={(event) => setInput(event.target.value)} maxLength={1200} placeholder="Exam ya vacancy ke baare mein poochhein…" aria-label="Ask SarkariPrep AI" style={{ minWidth: 0, flex: 1, border: "1px solid #d6e1da", borderRadius: 12, padding: "11px 12px", fontSize: 13, outlineColor: "#26784d" }} />
            <button disabled={loading || !input.trim()} type="submit" style={{ border: 0, borderRadius: 12, padding: "0 15px", background: loading || !input.trim() ? "#a9b9ae" : "#176b43", color: "white", fontWeight: 700, cursor: "pointer" }}>Send</button>
          </form>
          <div style={{ padding: "0 13px 10px", color: "#718078", fontSize: 10, background: "white" }}>AI answers can be wrong. Final dates and eligibility must be confirmed in the linked official notice.</div>
        </section>
      )}
      <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} style={{ display: "flex", alignItems: "center", gap: 9, marginLeft: "auto", border: "1px solid #d4e3d9", borderRadius: 999, padding: "12px 17px", background: "#102b20", color: "white", boxShadow: "0 8px 28px rgba(10,30,20,.25)", fontWeight: 800, fontSize: 13, cursor: "pointer" }}>
        <span aria-hidden="true">✦</span> Ask SarkariPrep AI
      </button>
    </div>
  );
}
