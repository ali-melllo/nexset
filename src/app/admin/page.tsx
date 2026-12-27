"use client";
import { useT } from "@/lib/useT";
import { useState } from "react";
import { Check, ShieldCheck, X } from "lucide-react";
import { HeadingSkeleton, ListSkeleton } from "@/components/Skeletons";
import { useQuery, withDb } from "@/lib/data";
import { useRoles } from "@/lib/roles";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { CARD, fmtToman } from "@/lib/ui";
import { cn } from "@/lib/utils";

interface Pay { kind: "event" | "booking" | "manager"; id: string; player: string; subject: string; amount: number; ref: string; created_at: string }
interface Log { at: string; action: string; entity: string; entity_id: string | null }
const KIND = { event: "Event entry", booking: "Spot booking", manager: "Manager registration" } as const;

// Staff only. Every action is enforced again inside the database (confirm_payment): the UI is not what protects it.
export default function Admin() {
  const tz = useT();
  const { me } = useStore();
  const { isStaff, isAdmin, loading } = useRoles(me);
  const pay = useQuery<Pay[]>(() => withDb((sb) => (isStaff ? sb.rpc("admin_pending_payments") : Promise.resolve({ data: [], error: null }))), `pay-${isStaff}`);
  const logs = useQuery<Log[]>(() => withDb((sb) => (isAdmin ? sb.rpc("admin_audit", { p_limit: 30 }) : Promise.resolve({ data: [], error: null }))), `audit-${isAdmin}`);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  if (loading || pay.loading) return <div className="mx-auto max-w-3xl"><HeadingSkeleton /><div className="mt-4"><ListSkeleton count={3} className="h-24" /></div></div>;
  if (!isStaff) return <div className="mx-auto max-w-md rounded-2xl border border-line bg-surface p-6 text-center"><ShieldCheck className="mx-auto text-mute" size={32} /><p className="mt-2 font-semibold">Admins and organizers only</p><p className="mt-1 text-sm text-mute">{tz("You do not have access to this page.")}</p></div>;
  const act = async (p: Pay, approve: boolean) => {
    if (!supabase) return; setBusy(p.id); setErr(null);
    const { error } = await supabase.rpc("confirm_payment", { p_kind: p.kind, p_id: p.id, p_approve: approve });
    if (error) setErr(error.message);
    await Promise.all([pay.reload(), logs.reload()]); setBusy(null);
  };
  return (
    <div className="mx-auto max-w-3xl pb-6">
      <a href="/admin/events" className="mb-3 inline-block rounded-xl border border-line px-4 py-2 text-sm">Create an event</a>
      <h1 className="text-2xl font-bold">{tz("Payments")}</h1>
      <p className="mb-4 text-sm text-mute">Players report payments they made manually. Confirm them here after you received the money. You cannot confirm your own payment.</p>
      {(pay.error || err) && <p role="alert" className="mb-3 rounded-xl bg-gold/25 p-3 text-sm">{err ?? pay.error}</p>}
      {(pay.data ?? []).length === 0 ? <p className="text-sm text-mute">Nothing is waiting for confirmation.</p> : (
        <ul className="space-y-2">{(pay.data ?? []).map((p) => (
          <li key={p.id} className={cn(CARD, "flex flex-wrap items-center justify-between gap-3 p-4")}>
            <span><span className="text-[11px] font-semibold uppercase tracking-wider text-brand">{KIND[p.kind]}</span><span className="block font-semibold">{p.player} · {p.subject}</span><span className="block text-xs text-mute">{fmtToman(p.amount)} · code {p.ref}</span></span>
            <span className="flex gap-2">
              <button disabled={busy === p.id} onClick={() => void act(p, true)} className="flex items-center gap-1.5 rounded-full bg-ok px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"><Check size={14} />Confirm</button>
              <button disabled={busy === p.id} onClick={() => void act(p, false)} className="flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-xs text-mute disabled:opacity-60"><X size={14} />Reject</button>
            </span></li>))}</ul>
      )}
      {isAdmin && (<><h2 className="mb-2 mt-8 text-lg font-bold">Audit log</h2>
        <ul className="space-y-1.5 text-xs">{(logs.data ?? []).map((l, i) => <li key={i} className={cn(CARD, "flex justify-between gap-3 p-2.5")}><span><b>{l.action}</b> · {l.entity} {l.entity_id ?? ""}</span><span className="shrink-0 text-mute">{new Date(l.at).toLocaleString("en-GB")}</span></li>)}</ul></>)}
    </div>
  );
}
