"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { supabase } from "@/lib/supabase";
import { useT } from "@/lib/useT";

// Large full-screen-safe Gregorian calendar. Days outside min..max, or fully booked at the spot, are disabled.
const iso = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
export default function DateModal({ value, min, max, spot, onPick, onClose }: { value: string; min: string; max: string; spot?: string; onPick: (v: string) => void; onClose: () => void }) {
  const tq = useT();
  const t = useT();
  const [month, setMonth] = useState(() => new Date(`${(value || min).slice(0, 7)}-01T00:00`));
  const [full, setFull] = useState<string[] | null>(spot ? null : []);
  useEffect(() => {
    let live = true;
    if (spot) void supabase?.rpc("full_days", { p_spot: spot, p_from: min, p_to: max }).then((r) => { if (live) setFull((r.data as string[]) ?? []); });
    return () => { live = false; };
  }, [spot, min, max]);
  const lang = document.documentElement.lang || "en";
  const y = month.getFullYear(), m = month.getMonth();
  const cells = [...Array<null>(month.getDay()).fill(null), ...Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => iso(new Date(y, m, i + 1)))];
  const move = (n: number) => setMonth(new Date(y, m + n, 1));
  const nav = "grid size-11 place-items-center rounded-xl border border-line text-xl disabled:opacity-30";
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={t("Pick a date")} onClick={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) onClose(); }} className="pointer-events-auto fixed inset-0 z-[120] flex items-end justify-center bg-black/70 md:items-center">
      <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-bg p-4 text-ink md:rounded-3xl">
        <div dir="ltr" className="flex items-center justify-between">
          <button type="button" aria-label={tq("Previous month")} disabled={iso(new Date(y, m, 0)) < min} onClick={() => move(-1)} className={nav}>‹</button>
          <b>{month.toLocaleDateString(lang, { month: "long", year: "numeric", calendar: "gregory" })}</b>
          <button type="button" aria-label={tq("Next month")} disabled={iso(new Date(y, m + 1, 1)) > max} onClick={() => move(1)} className={nav}>›</button>
        </div>
        <div dir="ltr" className="mt-3 grid grid-cols-7 gap-1 text-center">
          {Array.from({ length: 7 }, (_, i) => <span key={i} className="text-xs text-mute">{new Date(2026, 1, 1 + i).toLocaleDateString(lang, { weekday: "narrow", calendar: "gregory" })}</span>)}
          {cells.map((d, i) => d === null ? <span key={`x${i}`} /> : <button type="button" key={d} disabled={!full || d < min || d > max || full.includes(d)} aria-pressed={d === value} onClick={() => { onPick(d); onClose(); }} className={`aspect-square rounded-xl text-base font-semibold disabled:opacity-25 disabled:line-through ${d === value ? "bg-brand text-white" : "border border-line"}`}>{Number(d.slice(8))}</button>)}
        </div>
        {!full && <div aria-label={tq("Loading")} className="mt-2 h-2 animate-pulse rounded bg-brand/40" />}
        <button type="button" onClick={onClose} className="mt-3 w-full rounded-xl border border-line py-3 text-sm">{t("Close")}</button>
      </div>
    </div>, document.body);
}
