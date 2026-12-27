"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { authedFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { useRoles } from "@/lib/roles";
import { useStore, type Player } from "@/lib/store";
import { fmtDate, fmtToman } from "@/lib/ui";
import type { FormatId } from "@/lib/formats";

export interface Score { a: number; b: number; set: number; sets: { a: number; b: number }[]; setsToWin: number; winner: "A" | "B" | null }
export type GameStatus = "open" | "live" | "finished" | "cancelled";
export interface SpotCard {
  id: string; name: string; area: string; description: string; lat: number; lng: number; image_url: string | null; courts: number; surface: string; hours: string; price: string; rating: number;
  features: string[]; price_toman: number; environment: "indoor" | "outdoor"; entry: "free" | "paid"; open_games: number; next_game_at: string | null; images?: string[];
}
export interface GameCard {
  id: string; spot_id: string; created_by: string; title: string; notes: string; starts_at: string; ends_at: string; duration_min: number; format: FormatId; max_players: number; status: GameStatus; score: Score; is_active: boolean;
  spot_name: string; spot_area: string; spot_description: string; lat: number; lng: number; image_url: string | null; environment: "indoor" | "outdoor"; surface: string; price_toman: number; rating: number; hours: string; courts: number; features: string[];
  entry: "free" | "paid"; players_count: number; joined: boolean; host_name: string | null;
}

export const FORMAT_PLAYERS: Record<FormatId, number> = { "2v2": 4, "3v3": 6, "4v4": 8, "6v6": 12 };
export const when = (iso: string) => fmtDate(iso, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });
export const entryLabel = (priceToman: number) => (priceToman > 0 ? `Entry ${fmtToman(priceToman)}` : "Free entry");
export const navUrl = (lat: number, lng: number) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;
export const rpcMessage = (m: string) => (/function .* does not exist|schema cache|relation .* does not exist/i.test(m) ? "Database not updated yet. Run supabase/schema_v5_games.sql in the Supabase SQL Editor." : m);

// Runs a database function and returns an error message (or null).
export async function rpc(fn: string, args: Record<string, unknown> = {}): Promise<{ data: unknown; error: string | null }> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const r = await supabase.rpc(fn, args);
  return { data: r.data, error: r.error ? rpcMessage(r.error.message) : null };
}
export const notifyGame = (id: string) => void authedFetch("/api/push/notify", { method: "POST", body: JSON.stringify({ kind: "game_created", game: id }) }).catch(() => undefined);

// Calls `fn` (debounced) whenever one of the tables changes. Realtime sends one event per row, so bursts are merged into one reload.
export function useLive(tables: { table: string; filter?: string }[], fn: () => void, name: string) {
  const ref = useRef(fn); ref.current = fn;
  const key = JSON.stringify(tables);
  useEffect(() => {
    const sb = supabase; if (!sb) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    const go = () => { clearTimeout(t); t = setTimeout(() => ref.current(), 350); };
    const ch = sb.channel(`vc-${name}`);
    (JSON.parse(key) as { table: string; filter?: string }[]).forEach((x) => ch.on("postgres_changes", { event: "*", schema: "public", table: x.table, ...(x.filter ? { filter: x.filter } : {}) }, go));
    ch.subscribe();
    return () => { clearTimeout(t); void sb.removeChannel(ch); };
  }, [key, name]);
}

export interface GameCtx {
  game: GameCard | null; loading: boolean; error: string | null; me: string;
  members: Player[]; court: Record<string, string>; joined: boolean; host: boolean; isStaff: boolean; full: boolean;
  join: () => Promise<string | null>; leave: () => Promise<string | null>; cancel: () => Promise<string | null>; setStatus: (s: "open" | "live" | "finished") => Promise<string | null>;
  place: (slot: string, pid: string | null) => Promise<void>; setCourtMap: (m: Record<string, string>) => Promise<void>;
  score: (side: "A" | "B", delta: 1 | -1) => Promise<string | null>; resetScore: () => Promise<string | null>; reload: () => Promise<void>;
}

// Everything about ONE game: details, who joined, the court and the live score. Updates live for everyone watching.
export function useGame(id: string): GameCtx {
  const { user } = useAuth(), { s } = useStore();
  const me = user?.id ?? "";
  const roles = useRoles(me);
  const [game, setGame] = useState<GameCard | null>(null);
  const [ids, setIds] = useState<string[]>([]);
  const [court, setCourt] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const inflight = useRef(0); // while you are saving something, reloads are skipped so they cannot undo it

  const load = useCallback(async () => {
    const sb = supabase; if (!sb) return;
    const [g, m, c] = await Promise.all([
      sb.from("game_cards").select("*").eq("id", id).maybeSingle(),
      sb.from("game_players").select("player_id,joined_at").eq("game_id", id).order("joined_at"),
      sb.from("game_slots").select("slot,player_id").eq("game_id", id),
    ]);
    if (inflight.current > 0) return;
    const bad = g.error ?? m.error ?? c.error;
    if (bad) { setError(rpcMessage(bad.message)); setLoading(false); return; }
    setGame((g.data as GameCard | null) ?? null);
    setIds(((m.data ?? []) as { player_id: string }[]).map((x) => x.player_id));
    setCourt(Object.fromEntries(((c.data ?? []) as { slot: string; player_id: string }[]).map((x) => [x.slot, x.player_id])));
    setError(null); setLoading(false);
  }, [id]);
  useEffect(() => { void load(); }, [load]);
  useLive([{ table: "spot_games", filter: `id=eq.${id}` }, { table: "game_players", filter: `game_id=eq.${id}` }, { table: "game_slots", filter: `game_id=eq.${id}` }], () => void load(), `game-${id}`);

  const members = useMemo(() => { const by = new Map((s?.players ?? []).map((p) => [p.id, p])); return ids.map((i) => by.get(i)).filter((p): p is Player => Boolean(p)); }, [ids, s]);
  const joined = ids.includes(me), host = Boolean(game && game.created_by === me) || roles.isStaff;
  const act = useCallback(async (fn: string, args: Record<string, unknown>) => {
    inflight.current++;
    try { const r = await rpc(fn, { p_game: id, ...args }); if (r.error) setError(r.error); return r; }
    finally { inflight.current--; void load(); }
  }, [id, load]);
  const simple = useCallback((fn: string, args: Record<string, unknown> = {}) => async () => (await act(fn, args)).error, [act]);

  const place = useCallback(async (slot: string, pid: string | null) => {
    setCourt((c) => { const n = { ...c }; if (pid) { for (const k of Object.keys(n)) if (n[k] === pid) delete n[k]; n[slot] = pid; } else delete n[slot]; return n; });
    if (pid && !ids.includes(pid)) setIds((l) => [...l, pid]);
    if (pid) await act("game_place", { p_slot: slot, p_player: pid === me ? null : pid }); else await act("game_free_slot", { p_slot: slot });
  }, [act, ids, me]);
  const setCourtMap = useCallback(async (m: Record<string, string>) => { setCourt(m); await act("game_set_court", { p_map: m }); }, [act]);
  const score = useCallback(async (side: "A" | "B", delta: 1 | -1) => {
    const r = await act("game_score", { p_side: side, p_delta: delta });
    return r.error;
  }, [act]);

  return {
    game, loading, error, me, members, court, joined, host, isStaff: roles.isStaff, full: Boolean(game && game.players_count >= game.max_players),
    join: simple("join_game"), leave: simple("leave_game"), cancel: simple("cancel_game"),
    setStatus: async (st) => (await act("set_game_status", { p_status: st })).error,
    place, setCourtMap, score, resetScore: simple("game_reset_score"), reload: load,
  };
}
