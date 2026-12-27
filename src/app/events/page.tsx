"use client";
import T from "@/components/T";
import { useT } from "@/lib/useT";
import Link from "next/link";
import { MapPin, Users } from "lucide-react";
import { AnimatedList } from "@/components/ui/animated-list";
import { HeadingSkeleton, ListSkeleton } from "@/components/Skeletons";
import { useState } from "react";
import { SearchBar, Chips, MoreButton } from "@/components/SearchBar";
import { usePaged, useQuery, withDb, type EventRow } from "@/lib/data";
import { CARD, fmtDate, fmtToman } from "@/lib/ui";
import { cn } from "@/lib/utils";

const CHIP = { open: "bg-ok/25 text-ok", closed: "bg-gold/30 text-gold", done: "bg-white/20 text-white" } as const;

export default function Events() {
  const tq = useT();
  const t = useT();
  const [search, setSearch] = useState(""), [status, setStatus] = useState("");
  const ev = usePaged<EventRow>({ table: "events", cols: ["title", "subtitle", "venue", "address"], search, eq: { status }, order: "starts_at" });
  const rg = useQuery<{ event_id: string; n: number }[]>(() => withDb((sb) => sb.rpc("event_counts")), "event-counts");
  if (ev.loading && !ev.data) return <div className="mx-auto max-w-3xl lg:max-w-6xl"><HeadingSkeleton /><div className="mt-4"><ListSkeleton count={2} className="h-56" /></div></div>;
  const filled = (id: string) => (rg.data ?? []).find((r) => r.event_id === id)?.n ?? 0;
  return (
    <div className="mx-auto max-w-3xl lg:max-w-6xl">
      <h1 className="text-2xl font-bold">{t("Events")}</h1>
      <p className="mb-4 text-sm text-mute">{t("Tournaments and meetups. Open one to see the details, join and pay.")}</p>
      <div className="mb-4 space-y-2"><SearchBar value={search} onChange={setSearch} placeholder={t("Search events, venues…")} /><Chips label={tq("Status")} value={status} onChange={setStatus} options={[["", "All"], ["open", "Open"], ["closed", "Closed"], ["done", "Finished"]]} /></div>
      {ev.error && <p role="alert" className="rounded-xl bg-gold/25 p-3 text-sm">{ev.error}</p>}
      {!ev.error && (ev.data ?? []).length === 0 && <p className="text-sm text-mute">{t("No events yet. New ones will appear here.")}</p>}
      <AnimatedList delay={250} className="grid items-stretch gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {(ev.data ?? []).map((e) => {
          const d = new Date(e.starts_at);
          return (
            <Link key={e.id} href={`/events/${e.id}`} className={cn(CARD, "block overflow-hidden")}>
              <div className="relative h-32 p-4 text-white" style={{ background: "linear-gradient(135deg,#1f5fd1,#0b2a6b 62%,#f5b800 170%)" }}>
                <span className={cn("rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider", CHIP[e.status])}>{e.status}</span>
                <div className="absolute right-4 top-3 text-right leading-none"><div className="text-4xl font-bold">{fmtDate(e.starts_at, { day: "numeric" })}</div><div className="mt-1 text-xs uppercase tracking-wider text-white/80">{fmtDate(e.starts_at, { month: "short", year: "numeric" })}</div></div>
                <div className="absolute inset-x-4 bottom-3"><div className="text-lg font-bold leading-tight"><T>{e.title}</T></div><div className="text-xs text-white/80">{e.subtitle}</div></div>
              </div>
              <div className="grid grid-cols-2 gap-2 p-4 text-xs text-mute">
                <span className="flex items-center gap-1.5"><MapPin size={14} />{e.venue}</span>
                <span className="flex items-center gap-1.5"><Users size={14} />{filled(e.id)} / {e.capacity} players</span>
                <span>{fmtDate(d.toISOString(), { weekday: "long", hour: "2-digit", minute: "2-digit", hour12: false })}</span>
                <span className="text-right font-semibold text-ink">{e.format} · {fmtToman(e.fee_toman)}</span>
              </div>
            </Link>
          );
        })}
      </AnimatedList>
      <MoreButton show={ev.hasMore} onClick={ev.more} />
    </div>
  );
}
