"use client";
import T from "@/components/T";
import { useT } from "@/lib/useT";
import { useCallback, useEffect, useState } from "react";
import FormSelect from "@/components/FormSelect";
import { useAuth } from "@/lib/auth";
import { rpc } from "@/lib/games";
import { useRoles } from "@/lib/roles";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";

interface Reg { id: string; player_id: string; court: string | null }
export default function CourtPlayers({ id, courts }: { id: string; courts: string[] }) {
  const tl = useT();
  const { user } = useAuth(), { isStaff } = useRoles(user?.id ?? ""), { s } = useStore();
  const [regs, setRegs] = useState<Reg[]>([]), [err, setErr] = useState<string | null>(null);
  // Row level security returns every registration to staff and only your own to everyone else.
  const load = useCallback(async () => setRegs(((await supabase?.from("event_registrations").select("id,player_id,court").eq("event_id", id).eq("status", "confirmed"))?.data ?? []) as Reg[]), [id]);
  useEffect(() => { void load(); }, [load]);
  const assign = async (reg: string, court: string) => { setErr((await rpc("assign_court", { p_registration: reg, p_court: court === "none" ? "" : court })).error); await load(); };
  const mine = regs.find((r) => r.player_id === user?.id)?.court;
  return (<div className="mt-3 space-y-2">
    {mine && <p className="rounded-xl bg-brand/10 p-3 text-sm font-semibold">{tl("Your court:")}{" "}{mine}</p>}
    {err && <p role="alert" className="text-sm"><T>{err}</T></p>}
    {isStaff && regs.map((r) => { const name = s?.players.find((p) => p.id === r.player_id)?.name ?? "Player"; return (
      <div key={r.id} className="flex items-center justify-between gap-2 text-sm"><span>{name}</span>
        <FormSelect aria-label={`Court for ${name}`} value={r.court ?? "none"} onChange={(e) => void assign(r.id, e.target.value)} className="w-40">
          <option value="none">{tl("No court")}</option>{courts.map((c) => <option key={c} value={c}>{c}</option>)}
        </FormSelect></div>); })}
  </div>);
}
