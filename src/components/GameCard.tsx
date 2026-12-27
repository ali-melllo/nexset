"use client";
import Media from "@/components/Media";
import T from "@/components/T";
import { useT } from "@/lib/useT";
import Link from "next/link";
import { useState } from "react";
import { Clock, MapPin, Navigation, Users } from "lucide-react";
import { Pill, spotChips } from "@/components/SpotInfo";
import { artUri } from "@/lib/art";
import { FORMATS } from "@/lib/formats";
import { navUrl, rpc, when, type GameCard as G } from "@/lib/games";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/utils";

// One game. Join / leave works right here; "Map" opens the map on this spot, "Navigate" opens Google Maps directions.
export default function GameCard({ g, onChanged }: { g: G; onChanged: () => void }) {
  const tq = useT();
  const tl = useT();
  const t = useT();
  const [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null);
  const full = g.players_count >= g.max_players, closed = g.status === "finished" || g.status === "cancelled";
  const toggle = async () => {
    setBusy(true); setErr(null);
    const r = await rpc(g.joined ? "leave_game" : "join_game", { p_game: g.id });
    setBusy(false); if (r.error) setErr(r.error); else onChanged();
  };
  const pct = Math.min(100, Math.round((g.players_count / g.max_players) * 100));
  return (
    <article data-tilt className={cn(CARD, "flex h-full flex-col overflow-hidden")}>
      <Link href={`/games/${g.id}`} className="relative block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <Media loading="lazy" decoding="async" src={g.image_url ?? artUri(g.spot_id)} alt="" className="h-28 w-full object-cover" />
        <span className="absolute left-2 top-2 flex gap-1.5">
          <Pill tone="gold">{FORMATS[g.format].label}</Pill>
          {g.status === "live" && <span className="flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white"><span className="size-1.5 animate-pulse rounded-full bg-white" />{t("LIVE")}</span>}
          {g.status === "cancelled" && <Pill>{t("Cancelled")}</Pill>}{g.status === "finished" && <Pill>{t("Finished")}</Pill>}
        </span>
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <Link href={`/games/${g.id}`}><div className="font-semibold leading-tight">{g.title || g.spot_name}</div><div className="text-xs text-mute">{g.title ? `${g.spot_name} · ` : ""}{g.spot_area}</div></Link>
        <div className="flex items-center gap-1.5 text-xs"><Clock size={13} className="text-mute" />{when(g.starts_at)} · {g.duration_min} min</div>
        <div className="flex flex-wrap gap-1.5">{spotChips(g)}</div>
        <div>
          <div className="mb-1 flex items-center justify-between text-xs"><span className="flex items-center gap-1 text-mute"><Users size={13} />{g.players_count} / {g.max_players} players</span>{g.host_name && <span className="text-mute">{tl("Host")}{" "}{g.host_name}</span>}</div>
          <div className="h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} /></div>
        </div>
        {err && <p role="alert" className="rounded-lg bg-red-500/10 p-2 text-xs text-red-500"><T>{err}</T></p>}
        <div className="mt-auto grid grid-cols-[1fr_auto_auto] gap-2 pt-1">
          {closed ? <Link href={`/games/${g.id}`} className="rounded-xl border border-line py-2 text-center text-xs font-semibold">{t("Details")}</Link> : (
            <button onClick={() => void toggle()} disabled={busy || (!g.joined && full)} className={cn("rounded-xl py-2 text-xs font-semibold disabled:opacity-50", g.joined ? "border border-line" : "bg-brand text-white")}>{busy ? "…" : g.joined ? t("Leave game") : full ? "Full" : t("Join game")}</button>)}
          <Link href={`/spots?spot=${g.spot_id}`} aria-label={tq("Show on the map")} className="flex items-center gap-1 rounded-xl border border-line px-3 py-2 text-xs font-semibold"><MapPin size={14} />{t("Map")}</Link>
          <a href={navUrl(g.lat, g.lng)} target="_blank" rel="noreferrer" aria-label={tq("Navigate with Google Maps")} className="grid place-items-center rounded-xl bg-gold px-3 py-2 text-black"><Navigation size={14} /></a>
        </div>
      </div>
    </article>
  );
}
