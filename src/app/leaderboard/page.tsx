"use client";
import T from "@/components/T";
import { useT } from "@/lib/useT";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { GitCompareArrows } from "lucide-react";
import Podium from "@/components/Podium";
import Avatar from "@/components/Avatar";
import { Chips, SearchBar } from "@/components/SearchBar";
import { HeadingSkeleton, PodiumSkeleton } from "@/components/Skeletons";
import { useStore, type Player } from "@/lib/store";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/utils";

const rate = (p: Player) => (p.wins + p.losses ? p.wins / (p.wins + p.losses) : 0);
const CATS: { id: string; label: string; val: (p: Player) => number; fmt: (n: number) => string }[] = [
  { id: "wins", label: "Most wins", val: (p) => p.wins, fmt: (n) => `${n}` }, { id: "games", label: "Games played", val: (p) => p.games, fmt: (n) => `${n}` },
  { id: "rate", label: "Win rate", val: rate, fmt: (n) => `${Math.round(n * 100)}%` }, { id: "mvp", label: "MVP awards", val: (p) => p.mvps, fmt: (n) => `${n}` },
  { id: "streak", label: "Streak", val: (p) => p.streak, fmt: (n) => `${n}` },
];
const METRICS: [string, (p: Player) => number, (n: number) => string][] = [["Games", (p) => p.games, String], ["Wins", (p) => p.wins, String], ["Losses", (p) => p.losses, String], ["Win rate", (p) => rate(p) * 100, (n) => `${Math.round(n)}%`], ["MVP", (p) => p.mvps, String], ["Streak", (p) => p.streak, String]];

function Compare({ a, b }: { a: Player; b: Player }) {
  return (
    <div className={cn(CARD, "mb-4 p-4")}>
      <div className="mb-3 flex items-center justify-between text-sm font-semibold"><span className="flex items-center gap-2"><Avatar p={a} size={28} />{a.name}</span><span className="flex items-center gap-2">{b.name}<Avatar p={b} size={28} /></span></div>
      <div className="space-y-2.5">{METRICS.map(([k, f, fmt]) => { const x = f(a), y = f(b), t = Math.max(x + y, 1); return (
        <div key={k}><div className="mb-1 flex justify-between text-xs"><b className={x > y ? "text-brand" : ""}>{fmt(x)}</b><span className="text-mute">{k}</span><b className={y > x ? "text-brand" : ""}>{fmt(y)}</b></div>
          <div className="flex h-2 overflow-hidden rounded-full bg-line"><motion.div className="h-full" style={{ background: a.color }} initial={{ width: 0 }} animate={{ width: `${(x / t) * 100}%` }} transition={{ duration: 0.6 }} /><motion.div className="ml-auto h-full" style={{ background: b.color }} initial={{ width: 0 }} animate={{ width: `${(y / t) * 100}%` }} transition={{ duration: 0.6 }} /></div></div>); })}</div>
    </div>
  );
}

export default function Leaderboard() {
  const tq = useT();
  const tl = useT();
  const tz = useT();
  const { s } = useStore();
  const [pos, setPos] = useState("All");
  const [cat, setCat] = useState(CATS[0]);
  const [search, setSearch] = useState(""), [role, setRole] = useState(""), [city, setCity] = useState("");
  const [pick, setPick] = useState<string[]>([]), [open, setOpen] = useState<string | null>(null);
  const ranked = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...(s?.players ?? [])].filter((p) => (!role || p.role === role) && (!city || p.city === city) && (!q || `${p.name} ${p.username ?? ""} ${p.nick}`.toLowerCase().includes(q))).sort((a, b) => cat.val(b) - cat.val(a));
  }, [s, search, role, city, cat]);
  const rank = ranked.filter((p) => pos === "All" || p.role === pos);
  if (!s) return <div className="mx-auto max-w-2xl"><HeadingSkeleton /><div className="mt-4"><PodiumSkeleton /></div></div>;
  const cities = [...new Set(s.players.map((p) => p.city).filter((c): c is string => Boolean(c)))].sort();
  const cmp = pick.map((id) => s.players.find((p) => p.id === id)).filter((p): p is Player => Boolean(p));
  const toggle = (id: string) => setPick((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c.slice(-1), id]));
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">{tz("Rankings")}</h1>
      <p className="mb-3 text-sm text-mute"><T>{"Search, filter and compare players. Tap a row for its performance, tick two players to compare them."}</T></p>
      <div className="mb-4 space-y-2"><SearchBar value={search} onChange={setSearch} placeholder={tl("Search players…")} />
        <Chips label={tq("Ranking")} value={cat.id} onChange={(v) => setCat(CATS.find((c) => c.id === v) ?? CATS[0])} options={CATS.map((c): [string, string] => [c.id, c.label])} />
        <Chips label={tq("Role")} value={role} onChange={setRole} options={[["", "All roles"], ["Setter", "Setter"], ["Outside Hitter", "Outside"], ["Opposite", "Opposite"], ["Middle Blocker", "Middle"], ["Libero", "Libero"], ["Flexible", "Flexible"]]} />
        {cities.length > 1 && <Chips label={tq("City")} value={city} onChange={setCity} options={[["", "All cities"], ...cities.map((c): [string, string] => [c, c])]} />}</div>
      {cmp.length === 2 && <Compare a={cmp[0]} b={cmp[1]} />}
      {rank.length === 0 ? <p className="text-sm text-mute">{s.players.length === 0 ? "No players yet. Rankings appear as soon as someone joins." : "No players match your filters."}</p> : (<>
        <div role="tablist" className="mb-4 flex gap-2 overflow-x-auto pb-1">{["All", "Setter", "Outside Hitter", "Opposite", "Middle Blocker", "Libero", "Flexible"].map((r) => <button key={r} role="tab" aria-selected={pos === r} onClick={() => setPos(r)} className={`shrink-0 rounded-full border border-line px-4 py-2 text-xs font-semibold ${pos === r ? "bg-brand text-white" : ""}`}>{tl(r)}</button>)}</div>
        <Podium rank={rank} fmt={(p) => cat.fmt(cat.val(p))} />
        {rank.slice(0, 3).length > 0 && <p className="mt-3 text-center text-xs text-mute">{tl("Tick the compare button on two players below the podium to compare.")}</p>}
      </>)}
    </div>
  );
}
