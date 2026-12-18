"use client";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { GitCompareArrows } from "lucide-react";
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
  const { s } = useStore();
  const [cat, setCat] = useState(CATS[0]);
  const [search, setSearch] = useState(""), [role, setRole] = useState(""), [city, setCity] = useState("");
  const [pick, setPick] = useState<string[]>([]), [open, setOpen] = useState<string | null>(null);
  const rank = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...(s?.players ?? [])].filter((p) => (!role || p.role === role) && (!city || p.city === city) && (!q || `${p.name} ${p.username ?? ""} ${p.nick}`.toLowerCase().includes(q))).sort((a, b) => cat.val(b) - cat.val(a));
  }, [s, search, role, city, cat]);
  if (!s) return <div className="mx-auto max-w-2xl"><HeadingSkeleton /><div className="mt-4"><PodiumSkeleton /></div></div>;
  const cities = [...new Set(s.players.map((p) => p.city).filter((c): c is string => Boolean(c)))].sort();
  const cmp = pick.map((id) => s.players.find((p) => p.id === id)).filter((p): p is Player => Boolean(p));
  const toggle = (id: string) => setPick((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c.slice(-1), id]));
  const podium = [1, 0, 2].filter((i) => rank[i]);
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">Rankings</h1>
      <p className="mb-3 text-sm text-mute">Search, filter and compare players. Tap a row for its performance, tick two players to compare them.</p>
      <div className="mb-4 space-y-2"><SearchBar value={search} onChange={setSearch} placeholder="Search players…" />
        <Chips label="Ranking" value={cat.id} onChange={(v) => setCat(CATS.find((c) => c.id === v) ?? CATS[0])} options={CATS.map((c): [string, string] => [c.id, c.label])} />
        <Chips label="Role" value={role} onChange={setRole} options={[["", "All roles"], ["Setter", "Setter"], ["Outside Hitter", "Outside"], ["Opposite", "Opposite"], ["Middle Blocker", "Middle"], ["Libero", "Libero"], ["Flexible", "Flexible"]]} />
        {cities.length > 1 && <Chips label="City" value={city} onChange={setCity} options={[["", "All cities"], ...cities.map((c): [string, string] => [c, c])]} />}</div>
      {cmp.length === 2 && <Compare a={cmp[0]} b={cmp[1]} />}
      {rank.length === 0 ? <p className="text-sm text-mute">{s.players.length === 0 ? "No players yet. Rankings appear as soon as someone joins." : "No players match your filters."}</p> : (<>
        <div className="mb-5 grid grid-cols-3 items-end gap-2">{podium.map((i) => { const p = rank[i]; return (
          <div key={p.id} className={cn(CARD, "flex flex-col items-center p-3 text-center")} style={{ minHeight: i === 0 ? 190 : i === 1 ? 160 : 140, borderColor: i === 0 ? "#ffd21f" : undefined }}>
            <span className="mb-1 text-xl font-bold text-brand">{i + 1}</span><Avatar p={p} size={44} /><div className="mt-2 text-sm font-semibold">{p.name}</div><div className="text-lg font-bold">{cat.fmt(cat.val(p))}</div></div>); })}</div>
        <ol className="space-y-2">{rank.slice(3).map((p, i) => (
          <li key={p.id} className={cn(CARD, "overflow-hidden")}>
            <div className="flex items-center gap-3 p-3">
              <button onClick={() => setOpen(open === p.id ? null : p.id)} aria-expanded={open === p.id} className="flex flex-1 items-center gap-3 text-left"><span className="w-5 text-mute">{i + 4}</span><Avatar p={p} size={30} /><span className="flex-1 text-sm font-medium">{p.name}</span><span className="font-semibold">{cat.fmt(cat.val(p))}</span></button>
              <button onClick={() => toggle(p.id)} aria-pressed={pick.includes(p.id)} aria-label={`Compare ${p.name}`} className={cn("grid size-8 place-items-center rounded-full border", pick.includes(p.id) ? "border-brand bg-brand text-white" : "border-line text-mute")}><GitCompareArrows size={14} /></button>
            </div>
            <AnimatePresence initial={false}>{open === p.id && <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden"><div className="grid grid-cols-3 gap-2 border-t border-line p-3 text-center text-xs">{METRICS.map(([k, f, fmt]) => <div key={k}><div className="text-base font-bold">{fmt(f(p))}</div><div className="text-mute">{k}</div></div>)}</div></motion.div>}</AnimatePresence>
          </li>))}</ol>
        {rank.slice(0, 3).length > 0 && <p className="mt-3 text-center text-xs text-mute">Tick the compare button on two players below the podium to compare.</p>}
      </>)}
    </div>
  );
}
