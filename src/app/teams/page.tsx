"use client";
import { useT } from "@/lib/useT";
import Link from "next/link";
import { AnimatedList } from "@/components/ui/animated-list";
import { GridSkeleton, HeadingSkeleton } from "@/components/Skeletons";
import { useState } from "react";
import Avatar from "@/components/Avatar";
import { Chips, MoreButton, SearchBar } from "@/components/SearchBar";
import { usePaged, useQuery, withDb, type TeamRow } from "@/lib/data";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/utils";

export default function Teams() {
  const tq = useT();
  const tx = useT();
  const [tab, setTab] = useState<"teams" | "managers">("teams"), [search, setSearch] = useState(""), [city, setCity] = useState("");
  const t = usePaged<TeamRow>({ table: "teams", cols: ["name", "city", "tag"], search, eq: { city }, order: "rating", asc: false });
  type Mgr = { player_id: string; team_id: string | null; players: { name: string; username: string | null; city: string; avatar_url: string | null; color: string } };
  const m = usePaged<Mgr>({ table: "managers", select: "player_id,team_id,players!inner(name,username,city,avatar_url,color)", cols: ["players.name", "players.username", "players.city"], search, order: "since", asc: false });
  const cities = useQuery<{ city: string }[]>(() => withDb((sb) => sb.from("teams").select("city")), "team-cities");
  if (t.loading && !t.data) return <div className="mx-auto max-w-4xl xl:max-w-6xl"><HeadingSkeleton /><div className="mt-4"><GridSkeleton count={6} /></div></div>;
  return (
    <div className="mx-auto max-w-4xl xl:max-w-6xl">
      <h1 className="text-2xl font-bold">{tx("Teams")}</h1>
      <p className="mb-4 text-sm text-mute">{tx("Every crew in the league, ranked by rating.")}</p>
      <div className="mb-4 space-y-2">
        <Chips label={tq("Section")} value={tab} onChange={(v) => setTab(v as "teams" | "managers")} options={[["teams", "Teams"], ["managers", "Managers"]]} />
        <SearchBar value={search} onChange={setSearch} placeholder={tab === "teams" ? "Search teams or cities…" : "Search managers…"} />
        {tab === "teams" && <Chips label={tq("City")} value={city} onChange={setCity} options={[["", "All cities"], ...[...new Set((cities.data ?? []).map((c) => c.city))].sort().map((c): [string, string] => [c, c])]} />}
      </div>
      {tab === "managers" ? (<>
        {(m.data ?? []).length === 0 && <p className="text-sm text-mute">{tx("No managers found.")}</p>}
        <AnimatedList delay={150} className="grid items-stretch gap-3 sm:grid-cols-2">
          {(m.data ?? []).map((x) => (
            <Link key={x.player_id} href={x.players.username ? `/u/${x.players.username}` : "/teams"} className={cn(CARD, "flex h-full items-center gap-3 p-3")}>
              <Avatar p={{ name: x.players.name, color: x.players.color, avatar_url: x.players.avatar_url }} size={44} />
              <span className="min-w-0 flex-1"><span className="block font-semibold">{x.players.name}</span><span className="block text-xs text-mute">{x.players.city} · manager</span></span>
            </Link>))}
        </AnimatedList><MoreButton show={m.hasMore} onClick={m.more} />
      </>) : (<>
      {t.error && <p role="alert" className="rounded-xl bg-gold/25 p-3 text-sm">{t.error}</p>}
      {!t.error && (t.data ?? []).length === 0 && <p className="text-sm text-mute">{tx("No teams yet.")}</p>}
      <AnimatedList delay={200} className="grid items-stretch gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {(t.data ?? []).map((x, i) => (
          <Link key={x.id} href={`/teams/${x.id}`} className={cn(CARD, "relative block h-full overflow-hidden p-4")}>
            <span className="absolute -right-4 -top-6 text-8xl font-black opacity-10" style={{ color: x.color }}>{i + 1}</span>
            <div className="flex items-center gap-3">
              <span className="grid size-12 place-items-center rounded-2xl text-sm font-black text-white" style={{ background: x.color }}>{x.tag}</span>
              <div><div className="font-semibold">{x.name}</div><div className="text-xs text-mute">{x.city}{x.founded ? ` · since ${x.founded}` : ""}</div></div>
            </div>
            <dl className="mt-4 grid grid-cols-4 gap-2 text-center text-xs">
              {([["Rating", x.rating], ["Wins", x.wins], ["Losses", x.losses], ["Titles", x.titles]] as const).map(([k, v]) => <div key={k}><dd className="text-lg font-bold">{v}</dd><dt className="text-mute">{k}</dt></div>)}
            </dl>
          </Link>
        ))}
      </AnimatedList>
      <MoreButton show={t.hasMore} onClick={t.more} />
      </>)}
    </div>
  );
}
