"use client";
import T from "@/components/T";
import { useT } from "@/lib/useT";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { CheckCircle2, Clock, MapPin, Navigation, Trophy } from "lucide-react";
import Avatar from "@/components/Avatar";
import { HeadingSkeleton, ListSkeleton } from "@/components/Skeletons";
import { useQuery, withDb, type EventRow, type RegRow } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import { useStore } from "@/lib/store";
import { CARD, NOSCROLLBAR, fmtDate, fmtToman } from "@/lib/ui";
import { cn } from "@/lib/utils";

const PAY = { unpaid: "Payment due", awaiting: "Waiting for confirmation", paid: "Paid" } as const;
const Section = ({ id, title, children }: { id: string; title: string; children: ReactNode }) => (
  <section id={id} className="scroll-mt-24"><h2 className="mb-2 mt-7 text-lg font-bold"><T>{title}</T></h2>{children}</section>
);

export default function EventDetail() {
  const tl = useT();
  const t = useT();
  const { id } = useParams<{ id: string }>();
  const { s, me } = useStore();
  const ev = useQuery<EventRow>(() => withDb((sb) => sb.from("events").select("*").eq("id", id).single()), `ev-${id}`);
  const rg = useQuery<RegRow[]>(() => withDb((sb) => sb.rpc("event_participants", { p_event: id })), `rg-${id}`);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  if (ev.loading || !s) return <div className="mx-auto max-w-3xl"><HeadingSkeleton /><div className="mt-4"><ListSkeleton count={3} className="h-40" /></div></div>;
  if (ev.error || !ev.data) return <div className="mx-auto max-w-3xl"><p className="rounded-xl bg-gold/25 p-3 text-sm">{ev.error ?? "Event not found."}</p><Link href="/events" className="mt-3 inline-block text-sm text-brand">{t("Back to events")}</Link></div>;

  const e = ev.data;
  const all = rg.data ?? [];
  const regs = all.filter((r) => r.status !== "cancelled");
  const mine = regs.find((r) => r.player_id === me);
  const full = regs.length >= e.capacity;
  const act = async (fn: "join_event" | "cancel_registration" | "report_payment") => {
    if (!supabase) return;
    setBusy(true); setErr(null);
    const { error } = await supabase.rpc(fn, fn === "report_payment" ? { p_kind: "event", p_id: mine?.id } : { p_event: id });
    if (error) setErr(error.message);
    await rg.reload(); setBusy(false);
  };
  const days = Math.ceil((new Date(e.starts_at).getTime() - Date.now()) / 864e5);
  const map = e.lat && e.lng ? `https://www.google.com/maps/dir/?api=1&destination=${e.lat},${e.lng}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${e.venue} ${e.address}`)}`;
  const nav = [["overview", "Overview"], ["schedule", "Schedule"], ["rules", "Rules"], ["prizes", "Prizes"], ["awards", "Awards"], ["sponsors", "Sponsors"], ["venue", "Venue"], ["players", "Players"]];
  const player = (pid: string) => s.players.find((p) => p.id === pid);

  return (
    <div className="mx-auto max-w-3xl pb-6">
      <div className="relative overflow-hidden rounded-3xl p-5 pt-16 text-white" style={{ background: "linear-gradient(135deg,#1f5fd1,#0b2a6b 62%,#f5b800 190%)" }}>
        <span className="rounded-full bg-white/20 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider">{e.status}{e.status === "open" && days > 0 ? ` · in ${days} days` : ""}</span>
        <h1 className="mt-3 text-2xl font-bold leading-tight"><T>{e.title}</T></h1>
        <p className="mt-1 text-sm text-white/80">{e.subtitle}</p>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
        {([["Date", fmtDate(e.starts_at, { day: "numeric", month: "short", year: "numeric" })], ["Start", fmtDate(e.starts_at, { hour: "2-digit", minute: "2-digit", hour12: false })], ["Format", e.format], ["Entry fee", fmtToman(e.fee_toman)]] as const).map(([k, v]) => (
          <div key={k} className={cn(CARD, "p-3")}><div className="text-[11px] uppercase tracking-wider text-mute">{k}</div><div className="font-semibold">{v}</div></div>
        ))}
      </div>
      <div className={cn(CARD, "mt-2 p-3")}>
        <div className="mb-1.5 flex justify-between text-xs"><span className="text-mute">{t("Players registered")}</span><span className="font-semibold">{regs.length} / {e.capacity}</span></div>
        <div className="h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-brand transition-all" style={{ width: `${Math.min(100, (regs.length / e.capacity) * 100)}%` }} /></div>
      </div>

      {/* join and payment */}
      <div className="mt-4">
        {!mine ? (
          <button onClick={() => void act("join_event")} disabled={busy || e.status !== "open" || full} className="w-full rounded-2xl bg-gold py-3.5 text-sm font-semibold text-black active:scale-95 disabled:opacity-50">
            {e.status !== "open" ? "Registration closed" : full ? "Event is full" : busy ? "Joining…" : "Join this event"}
          </button>
        ) : (
          <div className="space-y-3">
            <div className="relative overflow-hidden rounded-2xl p-5 text-white" style={{ background: "linear-gradient(135deg,#0b0b0e,#0b2a6b 55%,#1f5fd1)" }}>
              <span className="absolute -right-8 -top-8 size-32 rounded-full bg-gold/25" />
              <div className="flex items-center justify-between text-[11px] uppercase tracking-widest text-white/70"><span>{t("Entry fee")}</span><span>{PAY[mine.payment_status]}</span></div>
              <div className="mt-5 text-3xl font-bold">{fmtToman(mine.amount)}</div>
              <div className="mt-6 flex flex-col gap-2 justify-between">
                <div><div className="text-[10px] uppercase text-nowrap tracking-widest text-white/60">{tl("Reference code")}</div><div className="font-mono text-nowrap text-xl tracking-[0.25em]">{mine.ref}</div></div>
                <div className="text-right text-xs text-white/80">Alireza Maleki</div>
              </div>
            </div>
            {mine.payment_status === "paid" ? (
              <p className="flex items-center gap-2 rounded-xl bg-ok/15 p-3 text-sm"><CheckCircle2 size={18} className="text-ok" />{t("Payment confirmed. You are in!")}</p>
            ) : mine.amount === 0 ? (
              <p className="rounded-xl bg-ok/15 p-3 text-sm">{tl("This event is free. The organizers will confirm your spot.")}</p>
            ) : mine.payment_status === "awaiting" ? (
              <p className="flex items-center gap-2 rounded-xl bg-gold/20 p-3 text-sm"><Clock size={18} />{tl("Thanks! The organizers will confirm your payment soon.")}</p>
            ) : (
              <>
                <p className="rounded-xl border border-line p-3 text-xs leading-5 text-mute">{tl("Payment is made")}{" "}<b className="text-ink">manually with the organizers</b> (in person or by arrangement), not in this app. Tell them your reference code. Your spot is confirmed after they receive the payment.</p>
                <button onClick={() => void act("report_payment")} disabled={busy} className="w-full rounded-2xl bg-brand py-3.5 text-sm font-semibold text-white active:scale-95 disabled:opacity-50">{t("I have paid")}</button>
              </>
            )}
            {mine.payment_status !== "paid" && <button onClick={() => void act("cancel_registration")} disabled={busy} className="w-full rounded-2xl border border-line py-3 text-sm text-mute">{t("Cancel my registration")}</button>}
          </div>
        )}
        {err && <p role="alert" className="mt-2 rounded-xl bg-red-500/10 p-3 text-sm text-red-500"><T>{err}</T></p>}
      </div>

      <div className={cn("sticky top-18 z-30 -mx-1 mt-5 flex gap-2 overflow-x-auto bg-bg/80 px-1 py-2 backdrop-blur", NOSCROLLBAR)}>
        {nav.map(([h, l]) => <a key={h} href={`#${h}`} className="shrink-0 rounded-full border border-line px-3.5 py-1.5 text-xs font-medium"><T>{l}</T></a>)}
      </div>

      <Section id="overview" title={tl("Overview")}><p className="text-sm leading-6 text-mute">{e.description}</p><p className="mt-2 text-xs text-mute">{tl("Organized by")}{" "}{e.organizer}</p></Section>
      <Section id="schedule" title={tl("Schedule")}>
        <ol className="relative space-y-3 border-l border-line pl-5">
          {e.schedule.map((x) => <li key={x.time} className="relative"><span className="absolute left-[-1.6rem] top-1 size-2.5 rounded-full bg-brand" /><span className="mr-2 font-mono text-sm font-semibold">{x.time}</span><span className="text-sm text-mute"><T>{x.label}</T></span></li>)}
        </ol>
      </Section>
      <Section id="rules" title={tl("Rules")}><ul className="space-y-2">{e.rules.map((r, i) => <li key={i} className={cn(CARD, "flex gap-3 p-3 text-sm")}><span className="font-bold text-brand">{i + 1}</span><span className="text-mute">{r}</span></li>)}</ul></Section>
      <Section id="prizes" title={tl("Prizes")}>
        <div className="grid grid-cols-3 gap-2">{e.prizes.map((p, i) => <div key={p.place} className={cn(CARD, "p-3 text-center")}><Trophy size={22} className={cn("mx-auto", i === 0 ? "text-gold" : "text-mute")} /><div className="mt-1 text-sm font-bold">{p.place}</div><div className="mt-1 text-[11px] leading-4 text-mute">{p.prize}</div></div>)}</div>
      </Section>
      <Section id="awards" title={tl("Awards")}>
        {(e.awards ?? []).length === 0 ? <p className="text-sm text-mute">{t("Awards will be announced soon.")}</p> : <div className="grid gap-2 sm:grid-cols-2">{e.awards.map((a) => <div key={a.title} className={cn(CARD, "p-3")}><div className="text-sm font-bold"><T>{a.title}</T></div><div className="text-xs text-mute">{a.desc}</div></div>)}</div>}
      </Section>
      <Section id="sponsors" title={tl("Sponsors")}>
        {(e.sponsors ?? []).length === 0 ? <p className="text-sm text-mute">{t("No sponsors yet.")}</p> : <div className="grid grid-cols-2 gap-2">{e.sponsors.map((x) => <div key={x.name} className={cn(CARD, "p-3 text-center")}><div className="text-sm font-bold">{x.name}</div><div className="text-[11px] uppercase tracking-wider text-mute">{x.tier}</div></div>)}</div>}
      </Section>
      <Section id="venue" title={tl("Venue")}>
        <div className={cn(CARD, "p-4")}>
          <div className="flex items-start gap-3"><MapPin className="mt-0.5 text-brand" size={20} /><div><div className="font-semibold">{e.venue}</div><div className="text-sm text-mute">{e.address}</div></div></div>
          <a href={map} target="_blank" rel="noreferrer" className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-brand py-3 text-sm font-semibold text-white"><Navigation size={16} />{tl("Navigate with Google Maps")}</a>
        </div>
      </Section>
      <Section id="players" title={`Players (${regs.length})`}>
        {regs.length === 0 ? <p className="text-sm text-mute">{t("Nobody has joined yet. Be the first!")}</p> : (
          <div className="grid gap-2 sm:grid-cols-2">{regs.map((r) => { const p = player(r.player_id); return p && (
            <div key={r.id} className={cn(CARD, "flex items-center gap-3 p-2.5")}><Avatar p={p} size={36} /><span className="flex-1 text-sm font-medium">{p.name}</span>
              <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase", r.payment_status === "paid" ? "bg-ok/20 text-ok" : "bg-line text-mute")}>{r.payment_status === "paid" ? "confirmed" : "pending"}</span></div>); })}</div>
        )}
      </Section>
      <div className="mt-8 grid grid-cols-3 gap-2 text-center text-xs font-medium">
        {([["/teams", "Teams"], [`/tournament-tree?event=${id}`, "Bracket"], ["/players", "The crew"]] as const).map(([h, l]) => <Link key={h} href={h} className={cn(CARD, "py-3")}><T>{l}</T></Link>)}
      </div>
    </div>
  );
}
