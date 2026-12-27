"use client";
import { useT } from "@/lib/useT";
import Link from "next/link";
import { useState } from "react";
import Avatar from "@/components/Avatar";
import { Chips, MoreButton, SearchBar } from "@/components/SearchBar";
import { AnimatedList } from "@/components/ui/animated-list";
import { GridSkeleton, HeadingSkeleton } from "@/components/Skeletons";
import { usePaged } from "@/lib/data";
import type { Player } from "@/lib/store";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/utils";

export default function Players() {
  const tq = useT();
  const tl = useT();
  const tz = useT();
  const [search, setSearch] = useState(""), [role, setRole] = useState("");
  const q = usePaged<Player & { username: string | null; country?: string }>({ table: "players", cols: ["name", "username", "full_name", "city", "nick"], search, eq: { role }, order: "name", size: 8 });
  if (q.loading && !q.data) return <div className="mx-auto max-w-4xl xl:max-w-6xl"><HeadingSkeleton /><div className="mt-4"><GridSkeleton count={6} /></div></div>;
  const rows = q.data ?? [];
  return (
    <div className="mx-auto max-w-4xl xl:max-w-6xl">
      <h1 className="text-2xl font-bold">{tz("The crew")}</h1>
      <p className="mb-4 text-sm text-mute">{q.count ?? rows.length} players. Tap a card to open the public profile.</p>
      <div className="mb-4 space-y-2"><SearchBar value={search} onChange={setSearch} placeholder={tl("Search name, username or city…")} />
        <Chips label={tq("Role")} value={role} onChange={setRole} options={[["", "All roles"], ["Setter", "Setter"], ["Outside Hitter", "Outside"], ["Opposite", "Opposite"], ["Middle Blocker", "Middle"], ["Libero", "Libero"], ["Flexible", "Flexible"]]} /></div>
      {q.error && <p role="alert" className="mb-3 rounded-xl bg-gold/25 p-3 text-sm">{q.error}</p>}
      {rows.length === 0 && !q.error && <p className="text-sm text-mute">{search || role ? "No players match your search." : "No players yet. New members appear here as they sign up."}</p>}
      <AnimatedList delay={200} className="grid items-stretch gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {rows.map((p) => {
          const body = (<>
            <span className="absolute right-3 top-1 text-6xl font-bold opacity-10" style={{ color: p.color }}>{p.number}</span>
            <div className="flex items-center gap-3"><Avatar p={p} size={48} /><div><div className="font-semibold">{p.name}{p.nick && <span className="font-normal text-mute"> “{p.nick}”</span>}</div><div className="text-xs text-mute">#{p.number} · {p.role}{p.city ? ` · ${p.city}` : ""}</div></div></div>
            <dl className="mt-3 grid grid-cols-4 gap-2 text-center text-xs">{([["Games", p.games], ["Wins", p.wins], ["MVP", p.mvps], ["Streak", p.streak]] as const).map(([k, v]) => <div key={k}><dd className="text-lg font-bold">{v}</dd><dt className="text-mute">{k}</dt></div>)}</dl></>);
          return p.username ? <Link key={p.id} href={`/u/${p.username}`} className={cn(CARD, "relative block h-full overflow-hidden p-4 py-3")}>{body}</Link> : <div key={p.id} className={cn(CARD, "relative h-full overflow-hidden p-4 py-3")}>{body}</div>;
        })}
      </AnimatedList>
      <MoreButton show={q.hasMore} onClick={q.more} />
    </div>
  );
}
