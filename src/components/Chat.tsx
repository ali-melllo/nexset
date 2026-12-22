"use client";
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Loader2, Send } from "lucide-react";
import Sheet from "@/components/Sheet";
import { BRAND } from "@/config/brand";
import { authedFetch } from "@/lib/api";
import { cn } from "@/lib/utils";
import Image from "next/image";
import { TypingAnimation } from "./ui/typing-animation";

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
        <div className="flex h-[55dvh] flex-col scrollbar-none [&::-webkit-scrollbar]:hidden">
          <div className="flex flex-col space-y-2 overflow-y-auto scrollbar-none [&::-webkit-scrollbar]:hidden pr-1 w-full" aria-live="polite">
            {msgs.map((m, i) =>
              <TypingAnimation
                duration={30}
                key={i}
                className={cn("max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm", m.role === "user" ? "ml-auto! mr-0! rounded-tr-none bg-brand text-white" : "bg-bg [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)] transform-gpu dark:[border:1px_solid_rgba(255,255,255,.1)] dark:[box-shadow:0_-20px_80px_-20px_#ffffff1f_inset] shadow-2xl rounded-tl-none! text-ink")}>
                {m.content}
              </TypingAnimation>)
            }
            {busy && <div className="flex w-fit items-center gap-2 rounded-2xl bg-bg px-3.5 py-2 text-sm text-mute"><Loader2 size={14} className="animate-spin" />Thinking…</div>}
            {msgs.length === 1 && <div className="flex flex-wrap gap-2 pt-1">{TIPS.map((t) => <button key={t} onClick={() => void send(t)} className="rounded-full border border-line px-3 py-1.5 text-xs">{t}</button>)}</div>}
            <div ref={end} />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); void send(text); }} className="mt-auto flex gap-2">
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={400} placeholder="Ask about the app…" className="min-w-0 flex-1 rounded-2xl border border-line bg-bg px-4 py-3 text-base outline-none focus:border-brand" />
            <button disabled={busy || !text.trim()} aria-label="Send" className="grid size-12 place-items-center rounded-2xl bg-brand text-white disabled:opacity-50"><Send size={18} /></button>
          </form>
        </div>
      </Sheet>
    </Ctx.Provider>
  );
}

export function ChatButton() {
  const { open } = useChat();
  return <button onClick={open} aria-label="Ask the assistant" className="absolute animate-pulse overflow-hidden flex justify-center items-center right-2 top-2 z-20 size-12 place-items-center rounded-full rounded-br-[1px] bg-bg [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)] transform-gpu dark:[border:1px_solid_rgba(255,255,255,.1)] dark:[box-shadow:0_-20px_80px_-20px_#ffffff1f_inset] shadow-2xl active:scale-90">
    <Image
      alt={"volleyball"}
      src={"/icons/assistant.webp"}
      height={500}
      width={500}
      className="size-12"
    />
  </button>;
}
