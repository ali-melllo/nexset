"use client";
import T from "@/components/T";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/useT";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { rpc, when } from "@/lib/games";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";

const NEXT = ["Mark arrived", "Money received", "Confirm payment", "Paid"];
interface Row { game: string; player: string; step: number; label: string }
export default function OwnerPage() {
  const tl = useT();
  const t = useT();
  const { user } = useAuth(), { s } = useStore();
  const [rows, setRows] = useState<Row[] | null>(null), [err, setErr] = useState<string | null>(null);
  const load = useCallback(async () => {
    if (!supabase || !user) return;
    const spots = (await supabase.from("spots").select("id").eq("owner_id", user.id).gt("price_toman", 0)).data ?? [];
    const games = (await supabase.from("game_cards").select("id,spot_name,starts_at").in("spot_id", spots.map((x) => x.id)).neq("status", "cancelled").order("starts_at", { ascending: false }).limit(20)).data ?? [];
    const ids = games.map((g) => g.id);
    const [m, p] = await Promise.all([supabase.from("game_players").select("game_id,player_id").in("game_id", ids), supabase.from("court_payments").select("*").in("game_id", ids)]);
    setRows(games.flatMap((g) => (m.data ?? []).filter((x) => x.game_id === g.id).map((x) => ({ game: g.id, player: x.player_id, label: `${g.spot_name}, ${when(g.starts_at)}`, step: p.data?.find((y) => y.game_id === g.id && y.player_id === x.player_id)?.step ?? 0 }))));
  }, [user]);
  useEffect(() => { void load(); }, [load]);
  const advance = async (r: Row) => { setErr((await rpc("court_pay_step", { p_game: r.game, p_player: r.player })).error); void load(); };
  return (<div className="mx-auto max-w-3xl space-y-2"><h1 className="text-xl font-bold">{t("Court payments")}</h1>
    {err && <p role="alert"><T>{err}</T></p>}
    {rows === null ? <p>{tl("Loading…")}</p> : rows.length === 0 && <p>{t("No players to check in yet.")}</p>}
    {rows?.map((r) => <div key={r.game + r.player} className="flex items-center justify-between gap-2 rounded-xl border p-3 text-sm">
      <div><b>{s?.players.find((p) => p.id === r.player)?.name ?? "Player"}</b><p><T>{r.label}</T></p><p>{tl("Step")}{" "}{r.step} of 3</p></div>
      <Button disabled={r.step === 3} onClick={() => void advance(r)} >{t(NEXT[r.step])}</Button>
    </div>)}
  </div>);
}
