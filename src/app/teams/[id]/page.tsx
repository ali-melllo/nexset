"use client";
import T from "@/components/T";
import { useT } from "@/lib/useT";
import Link from "next/link";
import { useParams } from "next/navigation";
import { HeadingSkeleton, ListSkeleton } from "@/components/Skeletons";
import { useQuery, withDb, type MatchRow, type TeamRow } from "@/lib/data";
import { useState } from "react";
import { rpc } from "@/lib/games";
import { useStore } from "@/lib/store";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/utils";

function Ring({ pct, color }: { pct: number; color: string }) {
  const r = 38, c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 100 100" className="size-28 -rotate-90" role="img" aria-label={`Win rate ${pct}%`}>
      <circle cx="50" cy="50" r={r} fill="none" strokeWidth="10" style={{ stroke: "var(--line)" }} />
      <circle cx="50" cy="50" r={r} fill="none" strokeWidth="10" strokeLinecap="round" stroke={color} strokeDasharray={`${(pct / 100) * c} ${c}`} className="transition-all duration-1000" />
      <text x="50" y="50" textAnchor="middle" dominantBaseline="central" className="rotate-90 origin-center text-[20px] font-bold" style={{ fill: "var(--ink)", transformOrigin: "50% 50%" }}>{pct}%</text>
    </svg>
  );
}

export default function TeamDetail() {
  const tl = useT();
  const tx = useT();
  const { id } = useParams<{ id: string }>();
  const { s, me } = useStore();
  const [leaving, setLeaving] = useState(false), [msg, setMsg] = useState<string | null>(null);
  const team = useQuery<TeamRow>(() => withDb((sb) => sb.from("teams").select("*").eq("id", id).single()), `team-${id}`);
  const all = useQuery<TeamRow[]>(() => withDb((sb) => sb.from("teams").select("*")), "teams-all");
  const ms = useQuery<MatchRow[]>(() => withDb((sb) => sb.from("tournament_matches").select("*").or(`team_a.eq.${id},team_b.eq.${id}`).order("id")), `tm-${id}`);
  if (team.loading || all.loading) return <div className="mx-auto max-w-3xl"><HeadingSkeleton /><div className="mt-4"><ListSkeleton count={3} className="h-40" /></div></div>;
  if (team.error || !team.data) return <div className="mx-auto max-w-3xl"><p className="rounded-xl bg-gold/25 p-3 text-sm">{team.error ?? "Team not found."}</p><Link href="/teams" className="mt-3 inline-block text-sm text-brand">{tx("Back to teams")}</Link></div>;

  const t = team.data;
  const names = Object.fromEntries((all.data ?? []).map((x) => [x.id, x]));
  const played = (ms.data ?? []).filter((m) => m.score_a !== null && m.score_b !== null);
  const rows = played.map((m) => { const a = m.team_a === id; const my = (a ? m.score_a : m.score_b) as number, opp = (a ? m.score_b : m.score_a) as number; const o = names[(a ? m.team_b : m.team_a) ?? ""]; return { id: m.id, round: m.round, my, opp, won: my > opp, opp_name: o?.name ?? "TBD" }; });
  const games = t.wins + t.losses, winRate = games ? Math.round((t.wins / games) * 100) : 0;
  const setsTotal = t.sets_for + t.sets_against, setPct = setsTotal ? Math.round((t.sets_for / setsTotal) * 100) : 0;
  const onRoster = t.roster.some((m) => m.player_id === me) && t.manager_player_id !== me;
  const leave = async () => { setMsg(null); const r = await rpc("leave_team", { p_team: id }); if (r.error) setMsg(r.error); else { setLeaving(false); await team.reload(); } };
  const mgr = s?.players.find((p) => p.id === t.manager_player_id);

  return (
    <div className="mx-auto max-w-3xl pb-6">
      <div className="relative overflow-hidden rounded-3xl p-5 pt-14 text-white" style={{ background: `linear-gradient(135deg, ${t.color}, #0b0b0e 120%)` }}>
        <span className="absolute -right-3 -top-4 text-9xl font-black text-white/10">{t.tag}</span>
        <h1 className="text-3xl font-bold">{t.name}</h1>
        <p className="mt-1 text-sm text-white/80">{t.city}{t.founded ? ` · founded ${t.founded}` : ""}{mgr ? ` · manager ${mgr.name}` : ""}</p>
        <p className="mt-3 max-w-md text-sm text-white/80">{t.about}</p>
      </div>

      <h2 className="mb-2 mt-6 text-lg font-bold">{tx("Analytics")}</h2>
      <div className="grid grid-cols-2 gap-2">
        <div className={cn(CARD, "flex flex-col items-center p-4")}><Ring pct={winRate} color={t.color} /><div className="mt-1 text-xs text-mute">{tl("Win rate ·")}{" "}{t.wins}W {t.losses}L</div></div>
        <div className={cn(CARD, "space-y-3 p-4")}>
          {([["Rating", t.rating], ["Titles", t.titles], ["Games", games]] as const).map(([k, v]) => <div key={k} className="flex items-baseline justify-between"><span className="text-xs text-mute">{k}</span><span className="text-xl font-bold">{v}</span></div>)}
        </div>
        <div className={cn(CARD, "col-span-2 p-4")}>
          <div className="mb-2 flex justify-between text-xs"><span className="text-mute">{tx("Sets won vs lost")}</span><span className="font-semibold">{t.sets_for} – {t.sets_against}</span></div>
          <div className="flex h-3 overflow-hidden rounded-full bg-line"><div className="h-full transition-all duration-1000" style={{ width: `${setPct}%`, background: t.color }} /></div>
        </div>
        <div className={cn(CARD, "col-span-2 p-4")}>
          <div className="mb-2 text-xs text-mute">{tx("Recent form")}</div>
          {rows.length === 0 ? <p className="text-sm text-mute">{tx("No recorded matches yet.")}</p> : <div className="flex gap-1.5">{rows.slice(-6).map((r) => <span key={r.id} className={cn("grid size-8 place-items-center rounded-lg text-xs font-bold text-white", r.won ? "bg-ok" : "bg-red-500")}>{r.won ? "W" : "L"}</span>)}</div>}
        </div>
      </div>

      {rows.length > 0 && (<><h2 className="mb-2 mt-6 text-lg font-bold">{tx("Match results")}</h2>
        <ul className="space-y-2">{rows.map((r) => <li key={r.id} className={cn(CARD, "flex items-center justify-between p-3 text-sm")}><span><span className="text-mute">{tl("Round")}{" "}{r.round} vs </span><b>{r.opp_name}</b></span><span className={cn("font-bold tabular-nums", r.won ? "text-ok" : "text-red-500")}>{r.my} – {r.opp}</span></li>)}</ul></>)}

      <h2 className="mb-2 mt-6 text-lg font-bold">{tx("Roster")}</h2>
      {t.roster.length === 0 ? <p className="text-sm text-mute">{tx("Roster not published yet.")}</p> : (
        <div className="grid gap-2 sm:grid-cols-2">{t.roster.map((m, i) => <div key={`${m.number}-${i}`} className={cn(CARD, "flex items-center gap-3 p-3")}><span className="grid size-10 place-items-center rounded-xl text-sm font-bold text-white" style={{ background: t.color }}>{m.number}</span><div><div className="text-sm font-semibold">{m.name}</div><div className="text-xs text-mute">{m.role}{m.player_id === me ? " · you" : ""}</div></div></div>)}</div>
      )}
      {onRoster && (leaving ? <div role="alertdialog" className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-line bg-surface p-3 text-sm"><span>{tl("Leave")}{" "}{t.name}?</span><span className="flex gap-2"><button onClick={() => setLeaving(false)} className="rounded-full border border-line px-3 py-1.5 text-xs">{tx("Stay")}</button><button onClick={() => void leave()} className="rounded-full bg-red-600 px-3 py-1.5 text-xs font-semibold text-white">{tx("Leave team")}</button></span></div> : <button onClick={() => setLeaving(true)} className="mt-3 w-full rounded-2xl border border-line py-3 text-sm text-mute">{tx("Leave this team")}</button>)}
      {msg && <p role="alert" className="mt-2 rounded-xl bg-red-500/10 p-3 text-sm text-red-500"><T>{msg}</T></p>}
      <Link href="/tournament-tree" className="mt-6 block rounded-2xl border border-line py-3 text-center text-sm font-medium">{tx("See the tournament tree")}</Link>
    </div>
  );
}
