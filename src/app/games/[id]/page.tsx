"use client";
import T from "@/components/T";
import { useT } from "@/lib/useT";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, CalendarCheck, Clock, Users } from "lucide-react";
import Avatar from "@/components/Avatar";
import { BookSheet } from "@/components/Booking";
import Invite from "@/components/Invite";
import dynamic from "next/dynamic";
import Scoreboard from "@/components/Scoreboard";
import SpotInfo, { Pill } from "@/components/SpotInfo";
import { HeadingSkeleton, ListSkeleton } from "@/components/Skeletons";
import { FORMATS } from "@/lib/formats";
import { useGame, when } from "@/lib/games";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/utils";

const Court = dynamic(() => import("@/components/Court"));
const TABS = [["info", "Info"], ["court", "3D court"], ["score", "Live score"]] as const;
type Tab = (typeof TABS)[number][0];

export default function GamePage() {
  const tq = useT();
  const tl = useT();
  const t = useT();
  const { id } = useParams<{ id: string }>();
  const ctx = useGame(id);
  const { game: g, members, court, joined, host, full, me, error } = ctx;
  const [tab, setTab] = useState<Tab>("info"), [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null), [book, setBook] = useState(false), [confirmCancel, setConfirmCancel] = useState(false);
  if (ctx.loading) return <div className="mx-auto max-w-3xl"><HeadingSkeleton /><div className="mt-4"><ListSkeleton count={3} className="h-40" /></div></div>;
  if (!g) return <div className="mx-auto max-w-3xl"><p className="rounded-xl bg-gold/25 p-3 text-sm">{error ?? "Game not found."}</p><Link href="/games" className="mt-3 inline-block text-sm text-brand">{t("Back to games")}</Link></div>;

  const closed = g.status === "finished" || g.status === "cancelled";
  const run = async (p: Promise<string | null>) => { setBusy(true); setErr(null); setErr(await p); setBusy(false); };
  const onCourt = new Set(Object.values(court));

  return (
    <div className="mx-auto max-w-3xl pb-6">
      <Link href="/games" className="mb-2 inline-flex items-center gap-1 text-sm text-mute"><ArrowLeft size={14} />{tl("All games")}</Link>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl text-nowrap font-bold leading-tight">
            {g.title || `${FORMATS[g.format].label} at ${g.spot_name}`}
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-mute"><span className="flex items-center gap-1"><Clock size={13} />{when(g.starts_at)} · {g.duration_min} min</span><span className="flex items-center gap-1"><Users size={13} />{g.players_count} / {g.max_players}</span></p></div>
        <div className="flex shrink-0 flex-col items-end gap-1.5"><Pill tone="gold">{FORMATS[g.format].label}</Pill>{g.status === "live" && <span className="rounded-full bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white">{tl("LIVE")}</span>}{closed && <Pill>{g.status === "finished" ? "Finished" : "Cancelled"}</Pill>}</div>
      </div>



      <div role="tablist" aria-label={tq("Game sections")} className="mt-4 grid grid-cols-3 rounded-2xl border border-line bg-surface p-1">
        {TABS.map(([v, l]) => <button key={v} role="tab" aria-selected={tab === v} onClick={() => setTab(v)} className={cn("rounded-xl py-2 text-xs font-semibold transition-colors", tab === v ? "bg-brand text-white" : "text-mute")}>{t(l)}</button>)}
      </div>

      <div className="mt-4">
        {tab === "info" && (
          <div className="space-y-5">
            <div className={cn(CARD, "space-y-2 p-4 text-sm")}>
              <div className="flex justify-between"><span className="text-mute">{t("Host")}</span><b>{g.host_name ?? "—"}</b></div>
              <div className="flex justify-between"><span className="text-mute">{t("Game type")}</span><b>{FORMATS[g.format].label}</b></div>
              <div className="flex justify-between"><span className="text-mute">{t("Players")}</span><b>{g.players_count} / {g.max_players}</b></div>
              {g.notes && <p className="border-t border-line pt-2 text-mute">{g.notes}</p>}
            </div>
            <section><h2 className="mb-2 text-lg font-bold">{tl("Players (")}{members.length})</h2>
              {members.length === 0 ? <p className="text-sm text-mute">{t("Nobody has joined yet.")}</p> : <ul className="grid gap-2 sm:grid-cols-2">{members.map((p) => (
                <li key={p.id} className={cn(CARD, "flex items-center gap-3 p-2.5")}><Avatar p={p} size={34} /><span className="flex-1 text-sm font-medium">{p.id === me ? "You" : p.name}{p.id === g.created_by && <span className="ml-2 text-[10px] font-bold text-gold">{t("HOST")}</span>}<span className="block text-[11px] text-mute"><T>{p.role}</T></span></span>{onCourt.has(p.id) && <span className="text-[10px] text-mute">{t("on court")}</span>}</li>))}</ul>}
            </section>
            <section><h2 className="mb-2 text-lg font-bold">{t("Spot")}</h2><SpotInfo spot={{ id: g.spot_id, name: g.spot_name, area: g.spot_area, description: g.spot_description, lat: g.lat, lng: g.lng, image_url: g.image_url, courts: g.courts, surface: g.surface, hours: g.hours, rating: g.rating, features: g.features, price_toman: g.price_toman, environment: g.environment }} />
              <div className="mt-3 grid grid-cols-2 gap-2"><Link href={`/spots/${g.spot_id}`} className="rounded-2xl border border-line py-3 text-center text-sm font-semibold">{t("All games here")}</Link><button onClick={() => setBook(true)} className="flex items-center justify-center gap-1.5 rounded-2xl border border-line py-3 text-sm font-semibold"><CalendarCheck size={15} />{t("Book the court")}</button></div></section>
          </div>
        )}
        {tab === "court" && <Court ctx={ctx} />}
        {tab === "score" && <Scoreboard ctx={ctx} />}
      </div>
      {!closed && <div className="mt-4 flex gap-2">
        <button onClick={() => void run(joined ? ctx.leave() : ctx.join())} disabled={busy || (!joined && full)} className={cn("flex-1 rounded-2xl py-3 text-sm font-semibold disabled:opacity-50", joined ? "border border-line" : "bg-brand text-white")}>{busy ? "…" : joined ? "Leave game" : full ? "Game is full" : "Join game"}</button>
        {host && <button onClick={() => setConfirmCancel(true)} className="rounded-2xl border border-line px-4 py-3 text-sm text-mute">{t("Cancel game")}</button>}
      </div>}
      {confirmCancel && <div role="alertdialog" className="mt-2 flex items-center justify-between gap-2 rounded-2xl border border-line bg-surface p-3 text-sm"><span>{t("Cancel this game for everyone?")}</span><span className="flex gap-2"><button onClick={() => setConfirmCancel(false)} className="rounded-full border border-line px-3 py-1.5 text-xs">{t("Keep it")}</button><button onClick={() => { setConfirmCancel(false); void run(ctx.cancel()); }} className="rounded-full bg-red-600 px-3 py-1.5 text-xs font-semibold text-white">{t("Cancel game")}</button></span></div>}
      {(err || error) && <p role="alert" className="mt-2 rounded-xl bg-red-500/10 p-3 text-sm text-red-500">{err ?? error}</p>}
      {g.created_by === me && !closed && <Invite game={g.id} taken={members.map((m) => m.id)} />}
      <BookSheet spot={book ? { id: g.spot_id, name: g.spot_name, price_toman: g.price_toman } : null} onClose={() => setBook(false)} onDone={() => undefined} />
    </div>
  );
}
