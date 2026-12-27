"use client";
import T from "@/components/T";
import { useT } from "@/lib/useT";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check, Clock, Dumbbell, Trophy } from "lucide-react";
import Sheet from "@/components/Sheet";
import { AnimatedList } from "@/components/ui/animated-list";
import { HeadingSkeleton, ListSkeleton } from "@/components/Skeletons";
import { LEARN, learnStats, type LearnItem } from "@/lib/learn";
import { useQuery, withDb } from "@/lib/data";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { CARD } from "@/lib/ui";
import { Chips } from "@/components/SearchBar";
import { cn } from "@/lib/utils";

type Row = { item_id: string; done: number[] };
const LEVEL = { Beginner: "bg-ok/20 text-ok", Intermediate: "bg-gold/30 text-gold", Advanced: "bg-red-500/20 text-red-500" } as const;

function Ring({ pct, size = 44 }: { pct: number; size?: number }) {
  const r = 18, c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 44 44" width={size} height={size} className="-rotate-90" aria-hidden>
      <circle cx="22" cy="22" r={r} fill="none" strokeWidth="5" style={{ stroke: "var(--line)" }} />
      <circle cx="22" cy="22" r={r} fill="none" strokeWidth="5" strokeLinecap="round" stroke="#1f5fd1" strokeDasharray={`${(pct / 100) * c} ${c}`} className="transition-all duration-700" />
    </svg>
  );
}

export default function Learn() {
  const tq = useT();
  const tl = useT();
  const t = useT();
  const { me } = useStore();
  const q = useQuery<Row[]>(() => withDb((sb) => sb.from("learn_progress").select("item_id,done").eq("player_id", me)), `learn-${me}`);
  const [prog, setProg] = useState<Record<string, number[]>>({});
  const [tab, setTab] = useState<"body" | "volleyball">("body");
  const [open, setOpen] = useState<LearnItem | null>(null);
  const [cat, setCat] = useState(""), [lvl, setLvl] = useState("");
  useEffect(() => { if (q.data) setProg(Object.fromEntries(q.data.map((r) => [r.item_id, r.done]))); }, [q.data]);
  if (q.loading) return <div className="mx-auto max-w-3xl xl:max-w-5xl"><HeadingSkeleton /><div className="mt-4"><ListSkeleton count={4} className="h-24" /></div></div>;

  const rows: Row[] = Object.entries(prog).map(([item_id, done]) => ({ item_id, done }));
  const st = learnStats(rows);
  const pctOf = (it: LearnItem) => Math.round((Math.min(prog[it.id]?.length ?? 0, it.steps.length) / it.steps.length) * 100);
  const write = async (id: string, done: number[]) => {
    setProg((p) => ({ ...p, [id]: done }));
    if (supabase) await supabase.from("learn_progress").upsert({ player_id: me, item_id: id, done, updated_at: new Date().toISOString() });
  };
  const toggle = (it: LearnItem, i: number) => { const cur = prog[it.id] ?? []; void write(it.id, cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i].sort((a, b) => a - b)); };
  const all = (it: LearnItem) => void write(it.id, (prog[it.id]?.length ?? 0) >= it.steps.length ? [] : it.steps.map((_, i) => i));

  return (
    <div className="mx-auto max-w-3xl pb-6 xl:max-w-5xl">
      <h1 className="text-2xl font-bold">{t("Learn")}</h1>
      <p className="mb-4 text-sm text-mute">{tl("Workouts for your body and drills for your game. Your progress is saved to your profile.")}</p>
      {q.error && <p role="alert" className="mb-3 rounded-xl bg-gold/25 p-3 text-sm">{q.error}</p>}
      <div className="flex items-center gap-4 rounded-3xl p-5 text-white" style={{ background: "linear-gradient(135deg,#1f5fd1,#0b2a6b 70%,#f5b800 200%)" }}>
        <div className="relative grid place-items-center"><Ring pct={st.pct} size={72} /><span className="absolute text-sm font-bold">{st.pct}%</span></div>
        <div><div className="text-lg font-bold">{st.items} of {LEARN.length} sessions complete</div><div className="text-xs text-white/80">{st.done} of {st.total} steps done</div></div>
        {st.pct === 100 && <Trophy className="ml-auto text-gold" />}
      </div>
      <div className="relative mt-4 grid grid-cols-2 rounded-2xl border border-line bg-surface p-1" role="tablist">
        {([["body", "Body workouts", Dumbbell], ["volleyball", "Volleyball", Trophy]] as const).map(([k, l, Icon]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setCat(""); }} className={cn("relative flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium transition-colors", tab === k ? "text-white" : "text-mute")}>
            {tab === k && <motion.span layoutId="learn-tab" className="absolute inset-0 rounded-xl bg-brand" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}<span className="relative flex items-center gap-2"><Icon size={16} /><T>{l}</T></span>
          </button>
        ))}
      </div>
      <div className="mt-4 space-y-2">
        <Chips label={tq("Skill")} value={cat} onChange={setCat} options={[["", "All skills"], ...[...new Set(LEARN.filter((i) => i.kind === tab).map((i) => i.cat))].map((c): [string, string] => [c, c])]} />
        <Chips label={tq("Difficulty")} value={lvl} onChange={setLvl} options={[["", "Any level"], ["Beginner", "Beginner"], ["Intermediate", "Intermediate"], ["Advanced", "Advanced"]]} />
      </div>
      <AnimatedList key={`${tab}-${cat}-${lvl}`} delay={100} className="mt-4 space-y-3">
        {LEARN.filter((i) => i.kind === tab && (!cat || i.cat === cat) && (!lvl || i.level === lvl)).map((it) => (
          <button key={it.id} onClick={() => setOpen(it)} className={cn(CARD, "flex w-full items-center gap-4 p-4 text-left")}>
            <div className="relative grid shrink-0 place-items-center"><Ring pct={pctOf(it)} /><span className="absolute text-[10px] font-bold">{pctOf(it)}%</span></div>
            <div className="min-w-0 flex-1"><div className="font-semibold"><T>{it.title}</T></div><div className="truncate text-xs text-mute"><T>{it.blurb}</T></div>
              <div className="mt-1.5 flex items-center gap-2 text-[11px]"><span className={cn("rounded-full px-2 py-0.5 font-semibold", LEVEL[it.level])}>{it.level}</span><span className="flex items-center gap-1 text-mute"><Clock size={11} />{it.minutes} min · {it.steps.length} steps</span></div></div>
          </button>
        ))}
      </AnimatedList>
      <Sheet open={open !== null} onClose={() => setOpen(null)} title={open?.title ?? ""}>
        {open && <div className="space-y-2">
          <p className="mb-2 text-sm text-mute"><T>{open.blurb}</T></p>
          {open.steps.map((s, i) => { const on = prog[open.id]?.includes(i) ?? false; return (
            <button key={i} onClick={() => toggle(open, i)} aria-pressed={on} className={cn("flex w-full items-start gap-3 rounded-2xl border p-3 text-left transition-colors", on ? "border-ok/40 bg-ok/10" : "border-line")}>
              <span className={cn("mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border text-white", on ? "border-ok bg-ok" : "border-line")}>{on && <Check size={14} />}</span>
              <span><span className={cn("block text-sm font-semibold", on && "line-through opacity-60")}>{i + 1}. <T>{s.t}</T></span><span className="block text-xs text-mute"><T>{s.d}</T></span></span>
            </button>); })}
          <button onClick={() => all(open)} className="mt-2 w-full rounded-2xl border border-line py-3 text-sm font-medium">{(prog[open.id]?.length ?? 0) >= open.steps.length ? "Reset this session" : "Mark everything done"}</button>
        </div>}
      </Sheet>
    </div>
  );
}
