"use client";
import { useEffect, useState } from "react";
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

export function BookSheet({ spot, onClose, onDone }: { spot: { id: string; name: string; price_toman: number } | null; onClose: () => void; onDone: () => void }) {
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
          <label className="block text-xs text-mute">Date<select value={f.day} onChange={(e) => setF({ ...f, day: e.target.value })} className={sel}>{days().map((d) => <option key={d} value={d}>{new Date(d + "T12:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}</option>)}</select></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs text-mute">Start<select value={f.start} onChange={(e) => setF({ ...f, start: Number(e.target.value) })} className={sel}>{Array.from({ length: 18 }, (_, i) => i + 6).map((h) => <option key={h} value={h}>{hh(h)}</option>)}</select></label>
            <label className="block text-xs text-mute">Hours<select value={f.hours} onChange={(e) => setF({ ...f, hours: Number(e.target.value) })} className={sel}>{[1, 2, 3, 4].map((h) => <option key={h}>{h}</option>)}</select></label>
          </div>
          <div className={cn(CARD, "flex items-center justify-between p-3 text-sm")}><span className="text-mute">Total</span><b>{fmtToman(total)}</b></div>
          {err && <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-500">{err}</p>}
          <button onClick={() => void book()} disabled={busy} className="w-full rounded-2xl bg-brand py-3.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Booking…" : "Request booking"}</button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="rounded-2xl p-5 text-white" style={{ background: "linear-gradient(135deg,#0b0b0e,#0b2a6b 55%,#1f5fd1)" }}>
            <div className="text-[11px] uppercase tracking-widest text-white/70">{b.day} · {hh(b.start_hour)} · {b.hours}h</div><div className="mt-2 text-3xl font-bold">{fmtToman(b.amount)}</div>
            <div className="mt-4 text-[10px] uppercase tracking-widest text-white/60">Reference code</div><div className="font-mono text-xl tracking-[0.25em]">{b.ref}</div>
          </div>
          {b.amount === 0 ? <p className="rounded-xl bg-ok/15 p-3 text-sm">This spot is free. Your booking is confirmed.</p> : b.payment_status === "awaiting" ? <p className="rounded-xl bg-gold/20 p-3 text-sm">Thanks! The organizers will confirm your payment soon.</p> : (<>
            <p className="rounded-xl border border-line p-3 text-xs leading-5 text-mute">Payment is made <b className="text-ink">manually with the organizers</b>, not in this app. Give them your reference code, then tap the button.</p>
            <button onClick={() => void paid()} disabled={busy} className="w-full rounded-2xl bg-brand py-3.5 text-sm font-semibold text-white disabled:opacity-60">I have paid</button></>)}
          {err && <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-500">{err}</p>}
        </div>
      )}
    </Sheet>
  );
}

export function MyBookings({ refreshKey }: { refreshKey: number }) {
  const q = useQuery<Booking[]>(() => withDb((sb) => sb.rpc("my_bookings")), `bookings-${refreshKey}`);
  const act = async (fn: string, args: Record<string, unknown>) => { if (!supabase) return; await supabase.rpc(fn, args); await q.reload(); };
  const rows = q.data ?? [];
  if (rows.length === 0) return null;
  return (
    <section className="mt-8"><h2 className="mb-3 flex items-center gap-2 font-semibold"><CalendarCheck size={16} />My bookings</h2>
      <ul className="space-y-2">{rows.map((b) => (
        <li key={b.id} className={cn(CARD, "flex flex-wrap items-center justify-between gap-2 p-3 text-sm")}>
          <span><b>{b.spot}</b><span className="block text-xs text-mute">{b.day} · {hh(b.start_hour)} · {b.hours}h · {b.ref}</span></span>
          <span className="flex items-center gap-2">
            <span className={cn("rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase", b.payment_status === "paid" ? "bg-ok/20 text-ok" : "bg-gold/25")}>{b.payment_status === "paid" ? "confirmed" : b.payment_status}</span>
            {b.payment_status === "unpaid" && <button onClick={() => void act("report_payment", { p_kind: "booking", p_id: b.id })} className="rounded-full bg-brand px-3 py-1 text-xs font-semibold text-white">I have paid</button>}
            {b.payment_status !== "paid" && <button onClick={() => void act("cancel_booking", { p_id: b.id })} className="rounded-full border border-line px-3 py-1 text-xs text-mute">Cancel</button>}
          </span>
        </li>))}
      </ul></section>
  );
}
