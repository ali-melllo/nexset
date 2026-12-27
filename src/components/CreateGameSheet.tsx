"use client";
import T from "@/components/T";
import { Input } from "@/components/ui/input";
import { useT } from "@/lib/useT";
import { DateField, TimeField } from "@/components/DateField";
import FormSelect from "@/components/FormSelect";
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

import SpotPicker from "@/components/SpotPicker";

// The ONE form for creating a game. Opened from the map page and from the games list (and from a spot's own page).
export default function CreateGameSheet({ open, spotId, onClose }: { open: boolean; spotId?: string | null; onClose: () => void }) {
  const tq = useT();
  const tl = useT();
  const t = useT();
  const router = useRouter();
  const spots = useQuery<{ id: string; name: string; area: string; country: string; lat: number; lng: number }[]>(() => withDb((sb) => sb.from("spots").select("id,name,area,country,lat,lng").order("name")), "spots-pick");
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
    <Sheet open={open} onClose={onClose} title={tl("Create a game")}>
      <div className="space-y-3 pb-20">
        <div className="block text-xs text-mute">{t("Spot")}<SpotPicker spots={spots.data ?? []} value={f.spot} onChange={(v) => set("spot", v)} /></div>
        <div className="grid grid-cols-2 gap-3">
          <div className="block text-xs text-mute">{t("Date")}<DateField spot={f.spot || undefined} value={f.date} min={today} max={last} onChange={(v) => set("date", v)} /></div>
          <div className="block text-xs text-mute">{t("Start time")}<TimeField value={f.time} onChange={(v) => set("time", v)} /></div>
        </div>
        <div><div className="mb-1 text-xs text-mute">{tl("Game type")}</div>
          <div role="radiogroup" aria-label={tq("Game type")} className="grid grid-cols-4 gap-2">{FORMAT_IDS.map((fm) => <button key={fm} type="button" role="radio" aria-checked={f.format === fm} onClick={() => pickFormat(fm)} className={cn("rounded-xl py-2.5 text-sm font-semibold", f.format === fm ? "bg-brand text-white" : "border border-line text-mute")}>{FORMATS[fm].label}</button>)}</div></div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-xs text-mute">{tl("Max players")}<Input type="number" inputMode="numeric" min={FORMAT_PLAYERS[f.format]} max={30} value={f.max} onChange={(e) => set("max", Number(e.target.value))} className={input} /></label>
          <label className="block text-xs text-mute">{tl("Length")}<FormSelect value={f.duration} onChange={(e) => set("duration", Number(e.target.value))} className={input}>{[60, 90, 120, 180].map((m) => <option key={m} value={m}>{m} min</option>)}</FormSelect></label>
        </div>
        <label className="block text-xs text-mute">{tl("Title (optional)")}<Input value={f.title} maxLength={60} onChange={(e) => set("title", e.target.value)} placeholder={tl("Friday night game")} className={input} /></label>
        <label className="block text-xs text-mute">{tl("Notes (optional)")}<textarea value={f.notes} maxLength={300} rows={2} onChange={(e) => set("notes", e.target.value)} placeholder={tl("Bring water, shoes with grip…")} className={cn(input, "resize-none")} /></label>
        {err && <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-500"><T>{err}</T></p>}
        <button onClick={() => void submit()} disabled={busy} className="w-full rounded-2xl bg-brand py-3.5 text-nowrap text-sm font-semibold text-white disabled:opacity-60">{busy ? "Creating…" : "Create game"}</button>
        <p className="text-center text-[11px] text-mute">{tl("You join your own game automatically and become its host.")}</p>
      </div>
    </Sheet>
  );
}
