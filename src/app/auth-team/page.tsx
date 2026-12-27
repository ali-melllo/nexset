"use client";
import T from "@/components/T";
import { Input } from "@/components/ui/input";
import { useT } from "@/lib/useT";
import FormSelect from "@/components/FormSelect";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BadgeCheck, Check, Clock, Plus, X } from "lucide-react";
import { HeadingSkeleton, ListSkeleton } from "@/components/Skeletons";
import Avatar from "@/components/Avatar";
import { useDebounced, useQuery, withDb } from "@/lib/data";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { CARD, fmtToman } from "@/lib/ui";
import { cn } from "@/lib/utils";

interface Member { name: string; role: string; player_id?: string }
interface App { id: string; manager_name: string; phone: string; city: string; team_name: string; tag: string; color: string; about: string; members: Member[]; amount: number; ref: string; payment_status: "unpaid" | "awaiting" | "paid"; status: "pending" | "approved" | "rejected"; team_id: string | null }
const FEE = 500000, MIN = 6, MAX = 14;
const ROLES = ["Setter", "Outside Hitter", "Opposite", "Middle Blocker", "Libero", "Flexible"];
const COLORS = ["#1f5fd1", "#f5b800", "#16a34a", "#db2777", "#7c3aed", "#0891b2", "#ea580c", "#475569"];
const STEPS = ["Manager", "Team", "Players", "Payment"];
const input = "mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2.5 text-base text-ink outline-none focus:border-brand";

function PayCard({ amount, ref_ }: { amount: number; ref_?: string }) {
  const tx = useT();
  return (
    <div className="relative overflow-hidden rounded-2xl p-5 text-white" style={{ background: "linear-gradient(135deg,#0b0b0e,#0b2a6b 55%,#1f5fd1)" }}>
      <span className="absolute -right-8 -top-8 size-32 rounded-full bg-gold/25" />
      <div className="text-[11px] uppercase tracking-widest text-white/70">{tx("Team registration fee")}</div>
      <div className="mt-2 text-3xl font-bold">{fmtToman(amount)}</div>
      <div className="mt-6"><div className="text-[10px] uppercase tracking-widest text-white/60">{tx("Reference code")}</div><div className="font-mono text-xl tracking-[0.25em]">{ref_ ?? "Issued on submit"}</div></div>
    </div>
  );
}

export default function AuthTeam() {
  const tq = useT();
  const tl = useT();
  const tx = useT();
  const { s, me } = useStore();
  const app = useQuery<App | null>(() => withDb((sb) => sb.rpc("my_manager_application")), `app-${me}`);
  const mgr = useQuery<{ team_id: string | null } | null>(() => withDb((sb) => sb.from("managers").select("team_id").eq("player_id", me).maybeSingle()), `mgr-${me}`);
  const [ps, setPs] = useState("");
  const addMember = (m: Member) => { if (members.length >= MAX) { setErr(`A team can have at most ${MAX} players.`); return; } if (m.player_id && members.some((x) => x.player_id === m.player_id)) return; setErr(null); setMembers((l) => [...l, m]); setPs(""); };
  const psTerm = useDebounced(ps.trim());
  const found = useQuery<{ id: string; name: string; username: string | null; role: string; color: string; avatar_url: string | null; city: string }[]>(() => withDb((sb) => psTerm.length < 2 ? Promise.resolve({ data: [], error: null }) : sb.from("players").select("id,name,username,role,color,avatar_url,city").or(`name.ilike.%${psTerm.replace(/[%,()*]/g, " ")}%,username.ilike.%${psTerm.replace(/[%,()*]/g, " ")}%`).limit(6)), `ps-${psTerm}`);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [f, setF] = useState({ manager_name: "", phone: "", city: "Tehran", team_name: "", tag: "", color: COLORS[0], about: "" });
  const [members, setMembers] = useState<Member[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!s || app.loading || mgr.loading) return <div className="mx-auto max-w-xl"><HeadingSkeleton /><div className="mt-4"><ListSkeleton count={2} className="h-40" /></div></div>;

  const a = app.data;
  const rpc = async (fn: string, args: Record<string, unknown>) => {
    if (!supabase) return; setBusy(true); setErr(null);
    const { error } = await supabase.rpc(fn, args);
    if (error) setErr(error.message);
    await Promise.all([app.reload(), mgr.reload()]); setBusy(false);
  };
  const check = (i: number): string | null => {
    if (i === 0) { if (f.manager_name.trim().length < 3) return "Enter your full name."; if (!/^\+?[0-9 ()-]{8,16}$/.test(f.phone.trim())) return "Enter a valid phone number."; if (!f.city.trim()) return "Enter your city."; }
    if (i === 1) { if (f.team_name.trim().length < 3) return "Enter a team name (3 characters or more)."; if (!/^[A-Za-z]{2,3}$/.test(f.tag.trim())) return "The tag must be 2 or 3 letters."; }
    if (i === 2) { if (members.length < MIN) return `Add at least ${MIN} players (${members.length} so far).`; }
    return null;
  };
  const go = (to: number) => { if (to > step) { const e = check(step); if (e) { setErr(e); return; } } setErr(null); setDir(to > step ? 1 : -1); setStep(to); };
  const submit = () => void rpc("apply_manager", { p_manager_name: f.manager_name, p_phone: f.phone, p_city: f.city, p_team_name: f.team_name, p_tag: f.tag, p_color: f.color, p_about: f.about, p_members: members.map((m) => ({ name: m.name.trim(), role: m.role, ...(m.player_id ? { player_id: m.player_id } : {}) })) });

  // already a manager
  if (mgr.data) return (
    <div className="mx-auto max-w-xl"><div className="rounded-3xl p-6 text-center text-white" style={{ background: "linear-gradient(135deg,#1f5fd1,#0b2a6b)" }}>
      <BadgeCheck className="mx-auto text-gold" size={40} /><h1 className="mt-3 text-2xl font-bold">{tx("You are a team manager")}</h1><p className="mt-1 text-sm text-white/80">{tx("Your team is registered and approved.")}</p>
      {mgr.data.team_id && <Link href={`/teams/${mgr.data.team_id}`} className="mt-4 inline-block rounded-full bg-gold px-6 py-2.5 text-sm font-semibold text-black">{tx("Open my team")}</Link>}</div></div>
  );

  // application already sent
  if (a && a.status !== "approved") {
    const paid = a.payment_status !== "unpaid";
    return (
      <div className="mx-auto max-w-xl pb-6">
        <h1 className="text-2xl font-bold">{a.team_name} <span className="text-mute">({a.tag})</span></h1>
        <p className="mb-4 text-sm text-mute">{tl("Manager application ·")}{" "}{a.members.length} players · {a.city}</p>
        <ol className="mb-4 space-y-2">
          {([["Application sent", true], ["Payment received by the organizers", a.payment_status === "paid"], ["Approved as team manager", false]] as const).map(([l, done], i) => (
            <li key={i} className={cn(CARD, "flex items-center gap-3 p-3 text-sm")}><span className={cn("grid size-7 place-items-center rounded-full text-white", done ? "bg-ok" : "bg-line")}>{done ? <Check size={14} /> : <Clock size={14} />}</span><T>{l}</T></li>
          ))}
        </ol>
        <PayCard amount={a.amount} ref_={a.ref} />
        {paid ? <p className="mt-3 rounded-xl bg-gold/20 p-3 text-sm">{a.payment_status === "paid" ? "Payment confirmed. Waiting for final approval." : "Thanks! The organizers will confirm your payment and approve your team soon."}</p> : (
          <>
            <p className="mt-3 rounded-xl border border-line p-3 text-xs leading-5 text-mute">{tl("Payment is made")}{" "}<b className="text-ink">manually with the organizers</b> (in person or by arrangement), not in this app. Give them your reference code. After you have paid, tap the button below.</p>
            <button onClick={() => void rpc("report_payment", { p_kind: "manager", p_id: a.id })} disabled={busy} className="mt-3 w-full rounded-2xl bg-brand py-3.5 text-sm font-semibold text-white disabled:opacity-60">{tx("I have paid")}</button>
          </>
        )}
        {err && <p role="alert" className="mt-3 rounded-xl bg-red-500/10 p-3 text-sm text-red-500"><T>{err}</T></p>}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl pb-6">
      <h1 className="text-2xl font-bold">{tx("Become a team manager")}</h1>
      <p className="mb-5 text-sm text-mute">{tx("Register your team in four steps. A manager can later access more team tools in the app.")}</p>
      {app.error && <p role="alert" className="mb-3 rounded-xl bg-gold/25 p-3 text-sm">{app.error}</p>}
      <ol className="relative mb-6 flex justify-between" aria-label={tq("Progress")}>
        <span aria-hidden className="absolute left-4 right-4 top-4 h-0.5 bg-line"><motion.span className="block h-full bg-brand" animate={{ width: `${(step / (STEPS.length - 1)) * 100}%` }} transition={{ type: "spring", stiffness: 200, damping: 28 }} /></span>
        {STEPS.map((l, i) => (
          <li key={l} className="relative z-10 flex flex-col items-center gap-1.5" aria-current={i === step ? "step" : undefined}>
            <span className={cn("grid size-8 place-items-center rounded-full border-2 text-xs font-bold transition-colors", i < step ? "border-brand bg-brand text-white" : i === step ? "border-brand bg-bg text-brand" : "border-line bg-bg text-mute")}>{i < step ? <Check size={14} /> : i + 1}</span>
            <span className={cn("text-[11px] font-medium", i === step ? "text-ink" : "text-mute")}><T>{l}</T></span>
          </li>
        ))}
      </ol>

      <AnimatePresence mode="wait" custom={dir}>
        <motion.div key={step} custom={dir} initial={{ opacity: 0, x: dir * 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -40 }} transition={{ duration: 0.22 }} className="space-y-4">
          {step === 0 && (<>
            <label className="block text-xs text-mute">{tl("Manager full name")}<Input value={f.manager_name} onChange={(e) => setF({ ...f, manager_name: e.target.value })} autoComplete="name" className={input} /></label>
            <label className="block text-xs text-mute">{tl("Phone number")}<Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} inputMode="tel" autoComplete="tel" placeholder="+98 912 000 0000" className={input} /></label>
            <label className="block text-xs text-mute">{tl("City")}<Input value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} className={input} /></label>
          </>)}
          {step === 1 && (<>
            <label className="block text-xs text-mute">{tl("Team name")}<Input value={f.team_name} maxLength={30} onChange={(e) => setF({ ...f, team_name: e.target.value })} className={input} /></label>
            <label className="block text-xs text-mute">{tl("Team tag (2 or 3 letters)")}<Input value={f.tag} maxLength={3} onChange={(e) => setF({ ...f, tag: e.target.value.toUpperCase() })} className={cn(input, "uppercase tracking-widest")} /></label>
            <div><div className="mb-1.5 text-xs text-mute">{tx("Team color")}</div><div className="flex gap-2">{COLORS.map((c) => <button key={c} type="button" aria-label={`Color ${c}`} aria-pressed={f.color === c} onClick={() => setF({ ...f, color: c })} className={cn("size-9 rounded-full ring-offset-2 ring-offset-bg", f.color === c && "ring-2 ring-ink")} style={{ background: c }} />)}</div></div>
            <label className="block text-xs text-mute">{tl("About the team (optional)")}<textarea value={f.about} maxLength={140} rows={3} onChange={(e) => setF({ ...f, about: e.target.value })} className={cn(input, "resize-none")} /></label>
            <div className="flex items-center gap-3 rounded-2xl p-4 text-white" style={{ background: `linear-gradient(135deg, ${f.color}, #0b0b0e 130%)` }}><span className="grid size-12 place-items-center rounded-2xl bg-white/20 font-black">{f.tag || "?"}</span><span className="font-semibold">{f.team_name || "Your team name"}</span></div>
          </>)}
          {step === 2 && (<>
            <p className="text-xs text-mute">{MIN} to {MAX} players. Search players who already have a profile, or add someone by name. <b className="text-ink">{members.length}</b> added.</p>
            <Input value={ps} onChange={(e) => setPs(e.target.value)} placeholder={tl("Search profiles by name or username…")} aria-label={tq("Search profiles")} className={input} />
            {ps.trim().length >= 2 && (
              <ul className="space-y-1" aria-label={tq("Search results")}>
                {(found.data ?? []).filter((x) => !members.some((m) => m.player_id === x.id)).map((x) => (
                  <li key={x.id}><button type="button" disabled={members.length >= MAX} onClick={() => addMember({ name: x.name, role: x.role, player_id: x.id })} className={cn(CARD, "flex w-full items-center gap-3 p-2 text-left text-sm disabled:opacity-40")}><Avatar p={x} size={32} /><span className="flex-1">{x.name}<span className="block text-[11px] text-mute">@{x.username ?? "player"} · {x.city}</span></span><Plus size={16} /></button></li>))}
                {found.loading && <li className="p-2 text-xs text-mute"><span aria-label={tq("Searching")} className="block h-10 w-full animate-pulse rounded-xl bg-brand/10" /></li>}
                {!found.loading && (found.data ?? []).filter((x) => !members.some((m) => m.player_id === x.id)).length === 0 && <li className="p-2 text-xs text-mute">No profile found for “{ps.trim()}”.</li>}
                <li><button type="button" disabled={members.length >= MAX || ps.trim().length < 2} onClick={() => addMember({ name: ps.trim().slice(0, 40), role: "Flexible" })} className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line py-2.5 text-sm text-mute disabled:opacity-40"><Plus size={16} />Add “{ps.trim()}” manually (no profile)</button></li>
              </ul>
            )}
            {s?.players.some((p) => p.id === me) && !members.some((m) => m.player_id === me) && ps.trim().length < 2 && (() => { const mine = s.players.find((p) => p.id === me); return mine ? <button type="button" onClick={() => addMember({ name: mine.name, role: mine.role, player_id: mine.id })} className="rounded-full border border-line px-3.5 py-1.5 text-xs font-medium text-mute">{tx("+ Add myself")}</button> : null; })()}
            {members.length === 0 ? <p className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-mute">{tx("No players yet. Search above to add the first one.")}</p> : (
              <ul className="space-y-2">{members.map((m, i) => {
                const prof = m.player_id ? s?.players.find((p) => p.id === m.player_id) : undefined;
                return (
                  <li key={`${m.player_id ?? "manual"}-${i}`} className="flex items-center gap-2">
                    <span className="w-6 text-center text-xs text-mute">{i + 1}</span>
                    {prof ? <Avatar p={prof} size={30} /> : <span className="grid size-7.5 shrink-0 place-items-center rounded-full bg-line text-xs font-semibold">{m.name[0]?.toUpperCase()}</span>}
                    <span className="min-w-0 flex-1 text-sm"><span className="block truncate font-medium">{m.name}</span><span className={cn("text-[10px] font-semibold uppercase", m.player_id ? "text-brand" : "text-mute")}>{m.player_id ? "Profile" : "Manual"}</span></span>
                    <FormSelect value={m.role} aria-label={`Role of ${m.name}`} onChange={(e) => setMembers(members.map((x, j) => (j === i ? { ...x, role: e.target.value } : x)))} className="w-28 rounded-xl border border-line bg-bg px-2 py-2.5 text-xs text-ink">{ROLES.map((r) => <option key={r}>{r}</option>)}</FormSelect>
                    <button type="button" aria-label={`Remove ${m.name}`} onClick={() => setMembers(members.filter((_, j) => j !== i))} className="grid size-9 place-items-center rounded-full text-mute"><X size={16} /></button>
                  </li>);
              })}</ul>
            )}
          </>)}
          {step === 3 && (<>
            <div className={cn(CARD, "space-y-1 p-4 text-sm")}><div className="font-semibold">{f.team_name} ({f.tag.toUpperCase()})</div><div className="text-xs text-mute">{tl("Manager:")}{" "}{f.manager_name} · {f.phone} · {f.city}</div><div className="text-xs text-mute">{members.length} players ({members.filter((m) => m.player_id).length} from profiles)</div></div>
            <PayCard amount={FEE} />
            <p className="rounded-xl border border-line p-3 text-xs leading-5 text-mute">{tl("Payment is made")}{" "}<b className="text-ink">manually with the organizers</b>, not in this app. Submit your application to get your reference code, then pay and tap &quot;I have paid&quot;. After they confirm it, your team is approved and you become a manager.</p>
          </>)}
        </motion.div>
      </AnimatePresence>

      {err && <p role="alert" className="mt-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-500"><T>{err}</T></p>}
      <div className="mt-6 flex gap-3">
        {step > 0 && <button onClick={() => go(step - 1)} className="rounded-2xl border border-line px-6 py-3.5 text-sm font-medium">{tx("Back")}</button>}
        {step < 3 ? <button onClick={() => go(step + 1)} className="flex-1 rounded-2xl bg-brand py-3.5 text-sm font-semibold text-white">{tx("Continue")}</button>
          : <button onClick={submit} disabled={busy} className="flex-1 rounded-2xl bg-gold py-3.5 text-sm font-semibold text-black disabled:opacity-60">{busy ? "Submitting…" : "Submit application"}</button>}
      </div>
    </div>
  );
}
