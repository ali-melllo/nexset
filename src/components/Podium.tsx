"use client";
import T from "@/components/T";
import { motion } from "framer-motion";
import Avatar from "@/components/Avatar";
import type { Player } from "@/lib/store";

const STYLE = [
  { card: "from-amber-300 to-amber-600 text-black", h: "min-h-56", medal: "🥇" },
  { card: "from-slate-200 to-slate-500 text-black", h: "min-h-48", medal: "🥈" },
  { card: "from-orange-300 to-orange-800 text-white", h: "min-h-44", medal: "🥉" },
];
// Second, first, third from left to right.
export default function Podium({ rank, fmt }: { rank: Player[]; fmt: (p: Player) => string }) {
  return (<div dir="ltr" className="mb-5 grid grid-cols-3 items-end gap-2 [perspective:900px]">
    {[1, 0, 2].map((i) => { const p = rank[i], s = STYLE[i]; return !p ? <span key={i} /> : (
      <motion.div data-tilt key={p.id} initial={{ opacity: 0, y: 40, rotateX: 30 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} transition={{ delay: i * 0.12, type: "spring" }}
        className={`relative flex ${s.h} flex-col items-center justify-end gap-1 overflow-hidden rounded-3xl bg-linear-to-b ${s.card} p-2 text-center shadow-2xl ring-1 ring-white/40`}>
        <span aria-hidden="true" className="absolute -top-4 text-8xl font-black opacity-15">{i + 1}</span>
        <span className="text-3xl">{s.medal}</span>
        <span className="rounded-full ring-4 ring-white/60"><Avatar p={p} size={i === 0 ? 64 : 52} /></span>
        <b className="w-full truncate text-sm">{p.name}</b>
        <span className="text-[10px] font-semibold uppercase opacity-80"><T>{p.role}</T></span>
        <span className="w-full rounded-xl bg-black/20 py-1 text-base font-bold">{fmt(p)}</span>
      </motion.div>); })}
  </div>);
}
