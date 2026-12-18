"use client";
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Loader2, Send, UserRound } from "lucide-react";
import Sheet from "@/components/Sheet";
import { BRAND } from "@/config/brand";
import { authedFetch } from "@/lib/api";
import { cn } from "@/lib/utils";

interface Msg { role: "user" | "assistant"; content: string }
const Ctx = createContext<{ open: () => void } | null>(null);
export const useChat = () => { const c = useContext(Ctx); if (!c) throw new Error("useChat must be used inside ChatProvider"); return c; };
const TIPS = ["How do I join an event?", "How does the court page work?", "How do I install the app?"];

export function ChatProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([{ role: "assistant", content: `Hi! I'm the ${BRAND.name} assistant. Ask me anything about the app.` }]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const value = useMemo(() => ({ open: () => setOpen(true) }), []);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [msgs, busy, open]);

  const send = async (t: string) => {
    const q = t.trim(); if (!q || busy) return;
    const next: Msg[] = [...msgs, { role: "user", content: q }];
    setMsgs(next); setText(""); setBusy(true);
    try {
      const r = await authedFetch("/api/chat", { method: "POST", body: JSON.stringify({ messages: next.slice(-10) }) });
      const j = (await r.json()) as { reply?: string; error?: string };
      setMsgs([...next, { role: "assistant", content: j.reply ?? j.error ?? "Something went wrong." }]);
    } catch { setMsgs([...next, { role: "assistant", content: "I could not reach the server. Check your connection and try again." }]); }
    finally { setBusy(false); }
  };

  return (
    <Ctx.Provider value={value}>
      {children}
      <Sheet open={open} onClose={() => setOpen(false)} title="Assistant">
        <div className="flex h-[55dvh] flex-col">
          <div className="flex-1 space-y-2 overflow-y-auto pr-1" aria-live="polite">
            {msgs.map((m, i) => <div key={i} className={cn("max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm", m.role === "user" ? "ml-auto bg-brand text-white" : "bg-bg text-ink")}>{m.content}</div>)}
            {busy && <div className="flex w-fit items-center gap-2 rounded-2xl bg-bg px-3.5 py-2 text-sm text-mute"><Loader2 size={14} className="animate-spin" />Thinking…</div>}
            {msgs.length === 1 && <div className="flex flex-wrap gap-2 pt-1">{TIPS.map((t) => <button key={t} onClick={() => void send(t)} className="rounded-full border border-line px-3 py-1.5 text-xs">{t}</button>)}</div>}
            <div ref={end} />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); void send(text); }} className="mt-3 flex gap-2">
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={400} placeholder="Ask about the app…" className="min-w-0 flex-1 rounded-2xl border border-line bg-bg px-4 py-3 text-sm outline-none focus:border-brand" />
            <button disabled={busy || !text.trim()} aria-label="Send" className="grid size-12 place-items-center rounded-2xl bg-brand text-white disabled:opacity-50"><Send size={18} /></button>
          </form>
        </div>
      </Sheet>
    </Ctx.Provider>
  );
}

export function ChatButton() {
  const { open } = useChat();
  return <button onClick={open} aria-label="Ask the assistant" className="absolute right-3 top-3 z-20 grid size-10 place-items-center rounded-full bg-white/15 text-white ring-1 ring-white/25 backdrop-blur active:scale-90"><UserRound size={20} /></button>;
}
