"use client";
import { useT } from "@/lib/useT";
import { useState } from "react";
import DateModal from "@/components/DateModal";
import FormSelect from "@/components/FormSelect";


// Values are local "YYYY-MM-DD" and "HH:MM" strings, matching the native inputs they replace.
const iso = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
const TIMES = Array.from({ length: 96 }, (_, i) => `${String(Math.floor(i / 4)).padStart(2, "0")}:${String((i % 4) * 15).padStart(2, "0")}`);

export function DateField({ value, onChange, min, max, spot }: { value: string; onChange: (v: string) => void; min?: string; max?: string; spot?: string }) {
  const [open, setOpen] = useState(false);
  const from = min ?? iso(new Date());
  const to = max ?? iso(new Date(Date.now() + 365 * 864e5));
  return (<>
    <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className="mt-1 w-full rounded-xl border border-line bg-bg p-3 text-start text-base text-ink">📅 {value || "—"}</button>
    {open && <DateModal value={value} min={from} max={to} spot={spot} onPick={onChange} onClose={() => setOpen(false)} />}
  </>);
}

export function TimeField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const tq = useT();
  const tx = useT();
  const times = !value || TIMES.includes(value) ? TIMES : [value, ...TIMES];
  return (
    <FormSelect aria-label={tq("Start time")} value={value} onChange={(e) => onChange(e.target.value)} className="mt-1 w-full">
      <option value="">{tx("Pick a time")}</option>
      {times.map((t) => <option key={t} value={t}>{t}</option>)}
    </FormSelect>
  );
}
