"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Sheet from "@/components/Sheet";
import { FORMAT_IDS, FORMATS, type FormatId } from "@/lib/formats";
import { useQuery, withDb } from "@/lib/data";
import { FORMAT_PLAYERS, notifyGame, rpc } from "@/lib/games";
import { cn } from "@/lib/utils";

const input = "mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2.5 text-base text-ink outline-none focus:border-brand md:text-sm";
const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// The ONE form for creating a game. Opened from the map page and from the games list (and from a spot's own page).
export default function CreateGameSheet({ open, spotId, onClose }: { open: boolean; spotId?: string | null; onClose: () => void }) {
  const router = useRouter();
  const spots = useQuery<{ id: string; name: string; area: string }[]>(() => withDb((sb) => sb.from("spots").select("id,name,area").order("name")), "spots-pick");
  const [f, setF] = useState({ spot: "", date: ymd(new Date()), time: "20:30", duration: 90, format: "6v6" as FormatId, max: 12, title: "", notes: "" });
  const [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null);
  useEffect(() => { if (open) { setErr(null); setF((v) => ({ ...v, spot: spotId ?? v.spot })); } }, [open, spotId]);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const pickFormat = (fm: FormatId) => setF((x) => ({ ...x, format: fm, max: FORMAT_PLAYERS[fm] }));

  const submit = async () => {
    if (!f.spot) { setErr("Choose a spot."); return; }
    const starts = new Date(`${f.date}T${f.time}`);
    if (Number.isNaN(starts.getTime())) { setErr("Choose a date and time."); return; }
    setBusy(true); setErr(null);
    const r = await rpc("create_game", { p_spot: f.spot, p_starts: starts.toISOString(), p_format: f.format, p_max: f.max, p_title: f.title, p_notes: f.notes, p_duration: f.duration });
    setBusy(false);
    if (r.error) { setErr(r.error); return; }
    const id = (r.data as { id: string }).id;
    notifyGame(id); onClose(); router.push(`/games/${id}`);
  };
  const today = ymd(new Date()), last = ymd(new Date(Date.now() + 60 * 864e5));
  return (
    <Sheet open={open} onClose={onClose} title="Create a game">
      <div className="space-y-3 pb-20">
        <label className="block text-xs text-mute">Spot
          <select value={f.spot} onChange={(e) => set("spot", e.target.value)} className={input}><option value="">Choose a spot…</option>{(spots.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.name} · {s.area}</option>)}</select></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-xs text-mute">Date<input type="date" min={today} max={last} value={f.date} onChange={(e) => set("date", e.target.value)} className={input} /></label>
          <label className="block text-xs text-mute">Start time<input type="time" value={f.time} onChange={(e) => set("time", e.target.value)} className={input} /></label>
        </div>
        <div><div className="mb-1 text-xs text-mute">Game type</div>
          <div role="radiogroup" aria-label="Game type" className="grid grid-cols-3 gap-2">{FORMAT_IDS.map((fm) => <button key={fm} type="button" role="radio" aria-checked={f.format === fm} onClick={() => pickFormat(fm)} className={cn("rounded-xl py-2.5 text-sm font-semibold", f.format === fm ? "bg-brand text-white" : "border border-line text-mute")}>{FORMATS[fm].label}</button>)}</div></div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-xs text-mute">Max players<input type="number" inputMode="numeric" min={FORMAT_PLAYERS[f.format]} max={30} value={f.max} onChange={(e) => set("max", Number(e.target.value))} className={input} /></label>
          <label className="block text-xs text-mute">Length<select value={f.duration} onChange={(e) => set("duration", Number(e.target.value))} className={input}>{[60, 90, 120, 180].map((m) => <option key={m} value={m}>{m} min</option>)}</select></label>
        </div>
        <label className="block text-xs text-mute">Title (optional)<input value={f.title} maxLength={60} onChange={(e) => set("title", e.target.value)} placeholder="Friday night game" className={input} /></label>
        <label className="block text-xs text-mute">Notes (optional)<textarea value={f.notes} maxLength={300} rows={2} onChange={(e) => set("notes", e.target.value)} placeholder="Bring water, shoes with grip…" className={cn(input, "resize-none")} /></label>
        {err && <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-500">{err}</p>}
        <button onClick={() => void submit()} disabled={busy} className="w-full rounded-2xl bg-brand py-3.5 text-nowrap text-sm font-semibold text-white disabled:opacity-60">{busy ? "Creating…" : "Create game"}</button>
        <p className="text-center text-[11px] text-mute">You join your own game automatically and become its host.</p>
      </div>
    </Sheet>
  );
}
