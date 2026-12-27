"use client";
import T from "@/components/T";
import CourtPlayers from "@/components/CourtPlayers";
import { useT } from "@/lib/useT";
import { Button } from "@/components/ui/button";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { rpc, useLive } from "@/lib/games";
import { useRoles } from "@/lib/roles";
import { supabase } from "@/lib/supabase";

interface Score { court: string; a: number; b: number }
export default function EventCourts({ id }: { id: string }) {
  const tx = useT();
  const { user } = useAuth(), { isStaff } = useRoles(user?.id ?? "");
  const [courts, setCourts] = useState<{ name: string; format: string }[]>([]);
  const [scores, setScores] = useState<Score[]>([]), [err, setErr] = useState<string | null>(null);
  useEffect(() => { void supabase?.from("events").select("courts").eq("id", id).maybeSingle().then((r) => setCourts(r.data?.courts ?? [])); }, [id]);
  const load = useCallback(async () => setScores(((await supabase?.from("event_court_scores").select("court,a,b").eq("event_id", id))?.data ?? []) as Score[]), [id]);
  useEffect(() => { void load(); }, [load]);
  useLive([{ table: "event_court_scores" }], () => void load(), `court-scores-${id}`);
  const point = async (court: string, side: "a" | "b", delta: number) => { setErr((await rpc("court_point", { p_event: id, p_court: court, p_side: side, p_delta: delta })).error); await load(); };
  if (!courts.length) return null;
  return (<section className="mx-auto mt-4 max-w-3xl"><h2 className="mb-2 text-lg font-bold">{tx("Courts")}</h2>
    {err && <p role="alert" className="text-sm"><T>{err}</T></p>}
    <ul className="grid gap-2 sm:grid-cols-2">{courts.map((c) => { const sc = scores.find((x) => x.court === c.name); return (
      <li key={c.name} className="rounded-xl border border-line p-3 text-sm">
        <div className="flex justify-between"><span>{c.name}</span><b>{c.format === "2v2" ? "2v2 beach" : c.format}</b></div>
        <p dir="ltr" aria-live="polite" className="py-2 text-center text-3xl font-bold">{sc?.a ?? 0} : {sc?.b ?? 0}</p>
        {isStaff && <div dir="ltr" className="grid grid-cols-4 gap-1">{([["a", 1], ["a", -1], ["b", -1], ["b", 1]] as const).map(([side, d]) => <Button variant="outline" size="sm" key={side + d} onClick={() => void point(c.name, side, d)} aria-label={`${c.name}, team ${side.toUpperCase()}, ${d > 0 ? "add" : "remove"} a point`}>{side.toUpperCase()} {d > 0 ? "+1" : "−1"}</Button>)}</div>}
      </li>); })}</ul>
    <CourtPlayers id={id} courts={courts.map((c) => c.name)} />
  </section>);
}
