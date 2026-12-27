"use client";
import T from "@/components/T";
import { useT } from "@/lib/useT";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Trophy } from "lucide-react";
import { HeadingSkeleton, ListSkeleton } from "@/components/Skeletons";
import { useQuery, withDb, type MatchRow, type TeamRow, type TournamentRow } from "@/lib/data";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/utils";

const chunk = <T,>(a: T[], n: number) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));
const roundName = (i: number, last: number) => (i === last ? "Final" : i === last - 1 ? "Semi-finals" : i === last - 2 ? "Quarter-finals" : `Round ${i + 1}`);

function MatchCard({ m, teams }: { m: MatchRow; teams: Record<string, TeamRow> }) {
  const done = m.score_a !== null && m.score_b !== null;
  const aw = done && (m.score_a as number) > (m.score_b as number), bw = done && !aw;
  const row = (id: string | null, sc: number | null, win: boolean) => {
    const t = id ? teams[id] : undefined;
    return (
      <div className={cn("flex items-center gap-2 px-2.5 py-1.5 text-xs", win ? "bg-brand/10 font-bold" : done ? "text-mute" : "")}>
        <span className="size-2 shrink-0 rounded-full" style={{ background: t?.color ?? "var(--line)" }} />
        <span className="flex-1 truncate">{t?.name ?? "TBD"}</span><span className="tabular-nums">{sc ?? "–"}</span>
      </div>
    );
  };
  return <div className={cn(CARD, "w-full divide-y divide-line overflow-hidden")}>{row(m.team_a, m.score_a, aw)}{row(m.team_b, m.score_b, bw)}</div>;
}

export default function TournamentTree() {
  const tl = useT();
  const tz = useT();
  const [ev, setEv] = useState<string | null>(null);
  useEffect(() => { setEv(new URLSearchParams(window.location.search).get("event") ?? ""); }, []);
  const tn = useQuery<TournamentRow[]>(() => withDb((sb) => (ev ? sb.from("tournaments").select("*").eq("event_id", ev).order("id") : sb.from("tournaments").select("*").order("id"))), `tn-${ev}`);
  const mt = useQuery<MatchRow[]>(() => withDb((sb) => sb.from("tournament_matches").select("*")), "tm");
  const tm = useQuery<TeamRow[]>(() => withDb((sb) => sb.from("teams").select("*")), "tm-teams");
  if (ev === null || tn.loading || mt.loading || tm.loading) return <div className="mx-auto max-w-4xl"><HeadingSkeleton /><div className="mt-4"><ListSkeleton count={2} className="h-72" /></div></div>;
  const teams = Object.fromEntries((tm.data ?? []).map((t) => [t.id, t]));
  const err = tn.error ?? mt.error ?? tm.error;
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-2xl font-bold">{tz("Tournament tree")}</h1>
      <p className="mb-4 text-sm text-mute">{ev ? "The bracket for this event: its teams, matches and champion." : "Brackets and results, for watching what is happening."}{ev && <> <Link href="/tournament-tree" className="text-brand">{tz("Show all tournaments")}</Link></>}</p>
      {err && <p role="alert" className="rounded-xl bg-gold/25 p-3 text-sm"><T>{err}</T></p>}
      {!err && (tn.data ?? []).length === 0 && <p className="text-sm text-mute">{ev ? "The bracket for this event has not been published yet." : "No tournaments yet."}</p>}
      {(tn.data ?? []).map((t) => {
        const ms = (mt.data ?? []).filter((m) => m.tournament_id === t.id);
        const rounds = [...new Set(ms.map((m) => m.round))].sort((a, b) => a - b);
        const final = ms.find((m) => m.round === rounds[rounds.length - 1]);
        const champ = final && final.score_a !== null && final.score_b !== null ? teams[((final.score_a > final.score_b ? final.team_a : final.team_b) ?? "")] : undefined;
        return (
          <section key={t.id} className="mb-10">
            <div className="mb-3 flex items-center gap-3"><h2 className="text-lg font-bold">{t.name}</h2><span className="rounded-full border border-line px-2.5 py-0.5 text-[10px] font-semibold uppercase text-mute">{t.status}</span></div>
            {champ && <div className="mb-3 flex items-center gap-3 rounded-2xl p-3 text-white" style={{ background: `linear-gradient(135deg, ${champ.color}, #0b0b0e 130%)` }}><Trophy className="text-gold" /><span className="text-sm">{tl("Champion:")}{" "}<b>{champ.name}</b></span></div>}
            <div className="flex min-h-[24rem] gap-6 overflow-x-auto pb-2 pr-2">
              {rounds.map((r, ri) => {
                const last = ri === rounds.length - 1;
                const list = ms.filter((m) => m.round === r).sort((a, b) => a.slot - b.slot);
                return (
                  <div key={r} className="flex min-w-[8.5rem] flex-1 flex-col">
                    <div className="mb-2 text-center text-[10px] font-semibold uppercase tracking-widest text-mute">{roundName(ri, rounds.length - 1)}</div>
                    <div className="flex flex-1 flex-col">
                      {chunk(list, 2).map((pair, pi) => (
                        <div key={pi} className="relative flex flex-1 flex-col">
                          {pair.map((m) => <div key={m.id} className="flex flex-1 items-center py-1.5"><MatchCard m={m} teams={teams} /></div>)}
                          {!last && pair.length === 2 && <><span aria-hidden className="absolute -right-3 bottom-1/4 top-1/4 w-3 rounded-r border-y border-r border-line" /><span aria-hidden className="absolute -right-6 top-1/2 w-3 border-t border-line" /></>}
                          {!last && pair.length === 1 && <span aria-hidden className="absolute -right-6 top-1/2 w-6 border-t border-line" />}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
