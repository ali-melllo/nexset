"use client";
import T from "@/components/T";
import { useT } from "@/lib/useT";
import FormSelect from "@/components/FormSelect";
import { useEffect, useState } from "react";
import { DateField } from "@/components/DateField";
import { CalendarCheck } from "lucide-react";
import Sheet from "@/components/Sheet";
import { useQuery, withDb } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import { CARD, fmtToman } from "@/lib/ui";
import { cn } from "@/lib/utils";

interface Booking { id: string; spot: string; spot_id: string; day: string; start_hour: number; hours: number; amount: number; ref: string; payment_status: "unpaid" | "awaiting" | "paid"; status: "pending" | "confirmed" | "cancelled" }
const days = () => Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; });
const hh = (h: number) => `${String(h).padStart(2, "0")}:00`;
const sel = "mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2.5 text-sm text-ink";
const rpcErr = (m: string) => (/function|schema cache/i.test(m) ? "Database not updated yet. Run supabase/schema_v4_security.sql." : m);

// Big calendar plus hour grid. Days outside the booking window and full or past hours are disabled.
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function SlotPicker({ spot, day, start, hours, onChange }: { spot?: string; day: string; start: number; hours: number; onChange: (day: string, start: number) => void }) {
  const tq = useT();
  const [full, setFull] = useState<number[] | null>(null);
  useEffect(() => { let live = true; setFull(null); if (spot) void supabase?.rpc("full_hours", { p_spot: spot, p_day: day }).then((r) => { if (live) setFull((r.data as number[]) ?? []); }); return () => { live = false; }; }, [spot, day]);
  const now = new Date(), last = new Date(); last.setDate(last.getDate() + 60);
  const off = (h: number) => (day === iso(now) && h <= now.getHours()) || h + hours > 24 || Array.from({ length: hours }, (_, i) => h + i).some((x) => full?.includes(x));
  return (<div className="space-y-2">
    <DateField spot={spot} value={day} min={iso(now)} max={iso(last)} onChange={(d) => onChange(d, start)} />
    {!full ? <div aria-label={tq("Loading hours")} className="h-24 animate-pulse rounded-xl bg-brand/10" /> :
      <div dir="ltr" className="grid grid-cols-4 gap-1">{Array.from({ length: 18 }, (_, i) => i + 6).map((h) => <button type="button" key={h} disabled={off(h)} aria-pressed={start === h} onClick={() => onChange(day, h)} className={`rounded-lg border border-line py-2 text-xs disabled:line-through disabled:opacity-30 ${start === h ? "bg-brand text-white" : ""}`}>{h}:00</button>)}</div>}
  </div>);
}

export function BookSheet({ spot, onClose, onDone }: { spot: { id: string; name: string; price_toman: number } | null; onClose: () => void; onDone: () => void }) {
  const tl = useT();
  const tz = useT();
  const [f, setF] = useState({ day: days()[0], start: 17, hours: 1 });
  const [b, setB] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { if (spot) { setB(null); setErr(null); } }, [spot]);
  const total = (spot?.price_toman ?? 0) * f.hours;
  const book = async () => {
    if (!supabase || !spot) return; setBusy(true); setErr(null);
    const { data, error } = await supabase.rpc("book_spot", { p_spot: spot.id, p_day: f.day, p_start: f.start, p_hours: f.hours });
    setBusy(false); if (error) { setErr(rpcErr(error.message)); return; }
    setB(data as Booking); onDone();
  };
  const paid = async () => {
    if (!supabase || !b) return; setBusy(true);
    const { error } = await supabase.rpc("report_payment", { p_kind: "booking", p_id: b.id });
    setBusy(false); if (error) { setErr(error.message); return; }
    setB({ ...b, payment_status: "awaiting" }); onDone();
  };
  return (
    <Sheet open={spot !== null} onClose={onClose} title={spot ? `Book ${spot.name}` : "Book"}>
      {!b ? (
        <div className="space-y-3">
          <SlotPicker spot={spot?.id} day={f.day} start={f.start} hours={f.hours} onChange={(day, start) => setF((x) => ({ ...x, day, start }))} />
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs text-mute">{tl("Hours")}<FormSelect value={f.hours} onChange={(e) => setF({ ...f, hours: Number(e.target.value) })} className={sel}>{[1, 2, 3, 4].map((h) => <option key={h}>{h}</option>)}</FormSelect></label>
          </div>
          <div className={cn(CARD, "flex items-center justify-between p-3 text-sm")}><span className="text-mute">{tz("Total")}</span><b>{fmtToman(total)}</b></div>
          {err && <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-500"><T>{err}</T></p>}
          <button onClick={() => void book()} disabled={busy} className="w-full rounded-2xl bg-brand py-3.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Booking…" : "Request booking"}</button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="rounded-2xl p-5 text-white" style={{ background: "linear-gradient(135deg,#0b0b0e,#0b2a6b 55%,#1f5fd1)" }}>
            <div className="text-[11px] uppercase tracking-widest text-white/70">{b.day} · {hh(b.start_hour)} · {b.hours}h</div><div className="mt-2 text-3xl font-bold">{fmtToman(b.amount)}</div>
            <div className="mt-4 text-[10px] uppercase tracking-widest text-white/60">{tl("Reference code")}</div><div className="font-mono text-xl tracking-[0.25em]">{b.ref}</div>
          </div>
          {b.amount === 0 ? <p className="rounded-xl bg-ok/15 p-3 text-sm">{tl("This spot is free. Your booking is confirmed.")}</p> : b.payment_status === "awaiting" ? <p className="rounded-xl bg-gold/20 p-3 text-sm">{tl("Thanks! The organizers will confirm your payment soon.")}</p> : (<>
            <p className="rounded-xl border border-line p-3 text-xs leading-5 text-mute">{tl("Payment is made")}{" "}<b className="text-ink">manually with the organizers</b>, not in this app. Give them your reference code, then tap the button.</p>
            <button onClick={() => void paid()} disabled={busy} className="w-full rounded-2xl bg-brand py-3.5 text-sm font-semibold text-white disabled:opacity-60">{tz("I have paid")}</button></>)}
          {err && <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-500"><T>{err}</T></p>}
        </div>
      )}
    </Sheet>
  );
}

export function MyBookings({ refreshKey }: { refreshKey: number }) {
  const tl = useT();
  const tz = useT();
  const q = useQuery<Booking[]>(() => withDb((sb) => sb.rpc("my_bookings")), `bookings-${refreshKey}`);
  const act = async (fn: string, args: Record<string, unknown>) => { if (!supabase) return; await supabase.rpc(fn, args); await q.reload(); };
  const rows = q.data ?? [];
  if (rows.length === 0) return null;
  return (
    <section className="mt-8"><h2 className="mb-3 flex items-center gap-2 font-semibold"><CalendarCheck size={16} />{tl("My bookings")}</h2>
      <ul className="space-y-2">{rows.map((b) => (
        <li key={b.id} className={cn(CARD, "flex flex-wrap items-center justify-between gap-2 p-3 text-sm")}>
          <span><b>{b.spot}</b><span className="block text-xs text-mute">{b.day} · {hh(b.start_hour)} · {b.hours}h · {b.ref}</span></span>
          <span className="flex items-center gap-2">
            <span className={cn("rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase", b.payment_status === "paid" ? "bg-ok/20 text-ok" : "bg-gold/25")}>{b.payment_status === "paid" ? "confirmed" : b.payment_status}</span>
            {b.payment_status === "unpaid" && <button onClick={() => void act("report_payment", { p_kind: "booking", p_id: b.id })} className="rounded-full bg-brand px-3 py-1 text-xs font-semibold text-white">{tz("I have paid")}</button>}
            {b.payment_status !== "paid" && <button onClick={() => void act("cancel_booking", { p_id: b.id })} className="rounded-full border border-line px-3 py-1 text-xs text-mute">{tl("Cancel")}</button>}
          </span>
        </li>))}
      </ul></section>
  );
}
