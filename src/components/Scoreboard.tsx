"use client";
import T from "@/components/T";
import { useT } from "@/lib/useT";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, RotateCcw, Trophy } from "lucide-react";
import type { GameCtx } from "@/lib/games";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/utils";

const SIDES = [{ id: "A" as const, name: "Team A", color: "#f5b800", fg: "text-black" }, { id: "B" as const, name: "Team B", color: "#1f5fd1", fg: "text-white" }];

// Live scoreboard of ONE game. Everyone watching sees points as they happen; only the host (or staff) can change them.
export default function Scoreboard({ ctx }: { ctx: GameCtx }) {
  const tl = useT();
  const t = useT();
  const { game, host, court, members, score, resetScore, setStatus } = ctx;
  const [err, setErr] = useState<string | null>(null), [busy, setBusy] = useState(false);
  if (!game) return null;
  const sc = game.score, closed = game.status === "cancelled";
  const target = sc.set === sc.setsToWin * 2 - 1 ? 15 : 25;
  const names = (side: "A" | "B") => Object.entries(court).filter(([k]) => k[0] === side).map(([, id]) => members.find((m) => m.id === id)?.name).filter(Boolean) as string[];
  const run = async (p: Promise<string | null>) => { setBusy(true); setErr(null); const e = await p; setErr(e); setBusy(false); };
  const wins = (side: "A" | "B") => sc.sets.filter((x) => (side === "A" ? x.a > x.b : x.b > x.a)).length;

  return (
    <div className="mx-auto max-w-md space-y-3">
      <div className="flex items-center justify-between text-xs text-mute">
        <span className="flex items-center gap-1.5">{game.status === "live" && <span className="size-2 animate-pulse rounded-full bg-red-600" />}{game.status === "live" ? "LIVE" : game.status === "finished" ? "Final" : game.status === "cancelled" ? "Cancelled" : "Not started"}</span>
        <span>{tl("Set")}{" "}{sc.set} · first to {target}, win by 2</span>
      </div>
      {sc.winner && <div className="flex items-center justify-center gap-2 rounded-2xl bg-gold p-3 text-sm font-bold text-black"><Trophy size={18} />{tl("Team")}{" "}{sc.winner} wins {wins(sc.winner)}–{wins(sc.winner === "A" ? "B" : "A")}</div>}
      <div className="grid grid-cols-2 gap-3">
        {SIDES.map((t) => (
          <div key={t.id} className={cn("rounded-3xl p-4 text-center", t.fg)} style={{ background: t.color }}>
            <div className="text-xs font-semibold uppercase tracking-widest opacity-80">{t.name}</div>
            <div className="relative my-2 h-24 overflow-hidden"><AnimatePresence mode="popLayout"><motion.div key={t.id === "A" ? sc.a : sc.b} initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ duration: 0.25 }} className="absolute inset-0 grid place-items-center text-7xl font-black tabular-nums">{t.id === "A" ? sc.a : sc.b}</motion.div></AnimatePresence></div>
            <div className="text-xs font-semibold opacity-80">{tl("Sets won:")}{" "}{wins(t.id)}</div>
            {host && !closed && !sc.winner && (
              <div className="mt-3 grid grid-cols-[auto_1fr] gap-2">
                <button aria-label={`Remove a point from ${t.name}`} disabled={busy} onClick={() => void run(score(t.id, -1))} className="grid size-11 place-items-center rounded-2xl bg-black/20 active:scale-95"><Minus size={18} /></button>
                <button aria-label={`Add a point to ${t.name}`} disabled={busy} onClick={() => void run(score(t.id, 1))} className="grid h-11 place-items-center rounded-2xl bg-black/30 active:scale-95"><Plus size={22} /></button>
              </div>
            )}
          </div>
        ))}
      </div>
      {sc.sets.length > 0 && <div className={cn(CARD, "p-3")}><div className="mb-2 text-xs text-mute">{t("Finished sets")}</div><div className="flex flex-wrap gap-2">{sc.sets.map((x, i) => <span key={i} className="rounded-full bg-line px-3 py-1 text-xs font-semibold tabular-nums">{tl("Set")}{" "}{i + 1}: {x.a}–{x.b}</span>)}</div></div>}
      {(["A", "B"] as const).some((x) => names(x).length > 0) && <div className={cn(CARD, "grid grid-cols-2 gap-3 p-3 text-xs")}>{SIDES.map((t) => <div key={t.id}><div className="mb-1 font-semibold">{t.name}</div><div className="text-mute">{names(t.id).join(", ") || "No players placed"}</div></div>)}</div>}
      {host && !closed && (
        <div className="grid grid-cols-2 gap-2">
          {game.status === "open" && <button disabled={busy} onClick={() => void run(setStatus("live"))} className="col-span-2 rounded-2xl bg-brand py-3 text-sm font-semibold text-white">{t("Start game")}</button>}
          {game.status !== "open" && game.status !== "finished" && <button disabled={busy} onClick={() => void run(setStatus("finished"))} className="rounded-2xl border border-line py-3 text-sm font-semibold">{t("Finish game")}</button>}
          {(sc.a + sc.b > 0 || sc.sets.length > 0) && <button disabled={busy} onClick={() => void run(resetScore())} className="flex items-center justify-center gap-1.5 rounded-2xl border border-line py-3 text-sm font-semibold"><RotateCcw size={14} />{t("Reset score")}</button>}
        </div>
      )}
      {!host && <p className="text-center text-xs text-mute">{t("Only the host can change the score. It updates here live.")}</p>}
      {err && <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-500"><T>{err}</T></p>}
    </div>
  );
}
