"use client";
import { useT } from "@/lib/useT";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Skeleton } from "@/components/Skeleton";
import HeroStack from "@/components/HeroStack";
import { FORMATS } from "@/lib/formats";
import { useQuery, withDb } from "@/lib/data";
import { rpc, useLive, when, type GameCard } from "@/lib/games";
import { cn } from "@/lib/utils";

export default function HomeLive() {
  const tq = useT();
  const t = useT();
  const q = useQuery<GameCard[]>(() => withDb((sb) => sb.from("game_cards").select("*").eq("is_active", true).order("starts_at").limit(1)), "home-next-game");
  useLive([{ table: "spot_games" }, { table: "game_players" }], () => void q.reload(), "home");
  const [now, setNow] = useState(0), [busy, setBusy] = useState(false);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  if (q.loading) return (
    <div className="mt-6 space-y-3" role="status" aria-label={tq("Loading")}>
      <div className="flex gap-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-14 bg-white/20" />)}</div>
      <Skeleton className="h-4 w-64 max-w-full bg-white/20" /><Skeleton className="h-11 w-40 rounded-full bg-white/20" /><Skeleton className="mt-6 h-36 rounded-2xl md:max-w-md" />
    </div>
  );
  const g = q.data?.[0];
  const diff = g && now ? Math.max(0, new Date(g.starts_at).getTime() - now) : 0;
  const parts = [["D", Math.floor(diff / 864e5)], ["H", Math.floor(diff / 36e5) % 24], ["M", Math.floor(diff / 6e4) % 60], ["S", Math.floor(diff / 1e3) % 60]] as const;
  const join = async () => { if (!g) return; setBusy(true); await rpc("join_game", { p_game: g.id }); setBusy(false); void q.reload(); };
  return (
    <div className="flex flex-col items-center">
      {g ? (
        <>
          <div className="mt-6 flex items-center gap-4" aria-label={tq("Countdown to next game")}>
            {parts.map(([u, v]) => <div className="flex gap-px items-center" key={u}><div className="text-2xl flex font-bold tabular-nums md:text-5xl">{now ? String(v).padStart(2, "0") : "--"}</div><div className="text-xl md:text-3xl font-bold text-gray-500">{u}</div></div>)}
          </div>
          <p className="mt-3 text-[10px] text-nowrap px-4 text-mute">{g.spot_name} · {when(g.starts_at)} · {g.players_count}/{g.max_players} players<span className="ml-2 rounded-full bg-gold px-2 py-0.5 text-xs font-semibold text-black">{FORMATS[g.format].label}</span></p>
        </>
      ) : <p className="mt-6 text-sm text-mute">{t("No upcoming game yet. Create one and invite the crew.")}</p>}
      <div className="mt-5 flex w-full gap-3">
        {g && (g.joined
          ? <Link href={`/games/${g.id}`} className="w-6/12 rounded-full bg-gold py-3 text-center text-sm font-semibold text-black">{t("Open my game")}</Link>
          : <button onClick={() => void join()} disabled={busy || g.players_count >= g.max_players} className={cn("rounded-full bg-gold w-6/12 py-3 text-nowrap text-sm font-semibold text-black text-center transition active:scale-95 disabled:opacity-60")}>{g.players_count >= g.max_players ? "Game is full" : t("Join next game")}</button>)}
        <Link href="/games" className="rounded-full w-6/12 text-center backdrop-blur-md text-nowrap border border-white/40 px-6 py-3 text-sm font-bold dark:text-white">{g ? t("All games") : t("Create a game")}</Link>
      </div>
      <div className="mt-10 w-full">
        <HeroStack />
        </div>
    </div>
  );
}
