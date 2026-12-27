"use client";
import { useT } from "@/lib/useT";
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Loader2, Send } from "lucide-react";
import { supabase } from "@/lib/supabase";
import VoiceButton from "@/components/VoiceButton";
import { rpc, when } from "@/lib/games";
import Sheet from "@/components/Sheet";
import { BRAND } from "@/config/brand";
import { authedFetch } from "@/lib/api";
import { cn } from "@/lib/utils";
import Image from "next/image";
import { TypingAnimation } from "./ui/typing-animation";

interface Msg { links?: { href: string; label: string; join?: string }[]; role: "user" | "assistant"; content: string }
const Ctx = createContext<{ open: () => void } | null>(null);
// Shortcut buttons for an AI answer, picked from the words in the question and the answer.
const PAGES = [["/games", "Games", /\bgames?\b|\bmatch/i], ["/spots", "Spots", /\bspots?\b|\bcourts?\b/i], ["/events", "Events", /\bevents?\b|tournament/i], ["/learn", "Learn", /\bdrill|\bskill|\btrain|\bserv/i]] as const;
const suggest = (msgs: { role: string; content: string }[]) => {
  const last = msgs[msgs.length - 1];
  if (msgs.length < 2 || last.role !== "assistant") return [];
  const text = `${msgs[msgs.length - 2].content} ${last.content}`;
  return PAGES.filter(([, , re]) => re.test(text)).slice(0, 3).map(([href, label]) => ({ href, label }));
};

export const useChat = () => { const c = useContext(Ctx); if (!c) throw new Error("useChat must be used inside ChatProvider"); return c; };
const TIPS = ["How do I join an event?", "How does the court page work?", "How do I install the app?"];

export function ChatProvider({ children }: { children: ReactNode }) {
  const tq = useT();
  const tl = useT();
  const t = useT();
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
      const j = (await r.json()) as { reply?: string; error?: string; games?: { id: string; format: string; spot_name: string; spot_area: string; starts_at: string; left: number }[] };
      const links = j.games?.length ? j.games.map((g) => ({ href: `/games/${g.id}`, join: g.id, label: `${g.format} at ${g.spot_name}, ${g.spot_area}, ${when(g.starts_at)} (${g.left} places)` })) : undefined;
      setMsgs([...next, { role: "assistant", content: j.reply ?? j.error ?? "Something went wrong.", links }]);
    } catch { setMsgs([...next, { role: "assistant", content: "I could not reach the server. Check your connection and try again." }]); }
    finally { setBusy(false); }
  };

  // Game searches run directly against the database; other questions go to the AI route.
  const findGames = async (query = "") => {
    if (query) { setMsgs((m) => [...m, { role: "user", content: query }]); setText(""); }
    const q = query.toLowerCase();
    const format = q.match(/\b([2346])\s*(?:v|vs|x)\s*\1\b/)?.[1];
    const day = q.includes("tomorrow") ? 1 : q.includes("today") || q.includes("tonight") ? 0 : null;
    const r = await supabase?.from("game_cards").select("id,spot_name,spot_area,format,starts_at,players_count,max_players,price_toman,environment").eq("is_active", true).order("starts_at").limit(200);
    const date = new Date(); date.setDate(date.getDate() + (day ?? 0));
    const found = (r?.data ?? []).filter((g) => g.players_count < g.max_players
      && (!format || g.format === `${format}v${format}`)
      && (day === null || new Date(g.starts_at).toDateString() === date.toDateString())
      && (!q.includes("free") || g.price_toman === 0)
      && (!q.includes("indoor") || g.environment === "indoor")
      && (!q.includes("outdoor") || g.environment === "outdoor"));
    const links = found.slice(0, 4).map((g) => ({ href: `/games/${g.id}`, label: `${g.format} at ${g.spot_name}, ${g.spot_area}, ${when(g.starts_at)} (${g.max_players - g.players_count} places)` }));
    setMsgs((m) => [...m, { role: "assistant", content: !r || r.error ? "I couldn't load games. Try again." : links.length ? "These games match:" : "No open games match that. Try another day or game type.", links }]);
  };
  const join = async (id: string) => {
    const { error } = await rpc("join_game", { p_game: id });
    setMsgs((m) => [...m, { role: "assistant", content: error ?? t("You joined the game."), links: [{ href: `/games/${id}`, label: "View game" }] }]);
  };
  return (
    <Ctx.Provider value={value}>
      {children}
      <Sheet open={open} onClose={() => setOpen(false)} title={tl("Assistant")}>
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
            {(msgs[msgs.length - 1].links ?? (busy ? [] : suggest(msgs))).map((l: { href: string; label: string; join?: string }) => <div key={l.href} className="flex gap-2"><a href={l.href} className="flex-1 block rounded-xl border border-line px-3 py-2 text-sm font-semibold">{t(l.label)}</a>{l.join && <button type="button" onClick={() => void join(l.join!)} className="rounded-xl bg-brand px-3 text-sm font-semibold text-white">{t("Join")}</button>}</div>)}
            {busy && <div className="flex w-fit items-center gap-2 rounded-2xl bg-bg px-3.5 py-2 text-sm text-mute"><Loader2 size={14} className="animate-spin" />{tl("Thinking…")}</div>}
            {msgs.length === 1 && <div className="flex flex-wrap gap-2 pt-1">{TIPS.map((t) => <button key={t} onClick={() => void send(t)} className="rounded-full border border-line px-3 py-1.5 text-xs">{t}</button>)}</div>}
            <div ref={end} />
          </div>
          <button type="button" onClick={() => void findGames()} className="rounded-full border border-line px-4 py-2 text-sm">{t("Find me a game")}</button>
          <form style={{ position: "relative" }} onSubmit={(e) => { e.preventDefault(); void send(text); }} className="mt-auto flex gap-2">
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={400} placeholder={tl("Ask about the app…")} className="min-w-0 flex-1 rounded-2xl border border-line bg-bg px-4 py-3 text-base outline-none focus:border-brand" />
            <VoiceButton onText={setText} onError={(m) => setMsgs((x) => [...x, { role: "assistant", content: t(m) }])} />
            <button disabled={busy || !text.trim()} aria-label={tq("Send")} className="grid size-12 place-items-center rounded-2xl bg-brand text-white disabled:opacity-50"><Send size={18} /></button>
          </form>
        </div>
      </Sheet>
    </Ctx.Provider>
  );
}

export function ChatButton() {
  const tq = useT();
  const { open } = useChat();
  return <button onClick={open} aria-label={tq("Ask the assistant")} className="absolute animate-pulse overflow-hidden flex justify-center items-center right-2 top-2 z-20 size-12 place-items-center rounded-full rounded-br-[1px] bg-bg [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)] transform-gpu dark:[border:1px_solid_rgba(255,255,255,.1)] dark:[box-shadow:0_-20px_80px_-20px_#ffffff1f_inset] shadow-2xl active:scale-90">
    <Image
      alt={"volleyball"}
      src={"/icons/assistant.webp"}
      height={500}
      width={500}
      className="size-12"
    />
  </button>;
}
