"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { NOT_CONFIGURED, supabase } from "@/lib/supabase";

export interface EventRow {
  id: string; title: string; subtitle: string; description: string; starts_at: string; ends_at: string | null; venue: string; address: string;
  lat: number | null; lng: number | null; format: string; capacity: number; fee_toman: number; status: "open" | "closed" | "done"; organizer: string;
  rules: string[]; schedule: { time: string; label: string }[]; prizes: { place: string; prize: string }[];
  awards: { title: string; desc: string }[]; sponsors: { name: string; tier: string }[];
}
export interface RegRow { id: string; event_id: string; player_id: string; team_id: string | null; status: "pending" | "confirmed" | "cancelled"; payment_status: "unpaid" | "awaiting" | "paid"; amount: number; ref: string }
export interface TeamRow {
  id: string; name: string; tag: string; color: string; city: string; about: string; founded: number | null; wins: number; losses: number; titles: number;
  rating: number; sets_for: number; sets_against: number; manager_player_id: string | null; roster: { name: string; role: string; number: number; player_id?: string }[];
}
export interface TournamentRow { id: string; event_id: string | null; name: string; status: string }
export interface MatchRow { id: string; tournament_id: string; round: number; slot: number; team_a: string | null; team_b: string | null; score_a: number | null; score_b: number | null }

type Res = PromiseLike<{ data: unknown; error: { message: string } | null; count?: number | null }>;
export const withDb = (fn: (sb: SupabaseClient) => Res): Res =>
  supabase ? fn(supabase) : Promise.resolve({ data: null, error: { message: NOT_CONFIGURED } });

// Small fetch hook: `key` decides when the query runs again.
// Identical queries that are in flight at the same moment share one request. reload() is always fresh.
const inflight = new Map<string, Promise<unknown>>();

export function useQuery<T>(fn: () => Res, key: string) {
  const ref = useRef(fn); ref.current = fn;
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [count, setCount] = useState<number | null>(null);
  const run = useCallback(async (share: boolean) => {
    const id = `${key}|${ref.current.toString()}`;
    let req = share ? (inflight.get(id) as Res | undefined) : undefined;
    if (!req) {
      const fresh = Promise.resolve(ref.current());
      inflight.set(id, fresh);
      void fresh.finally(() => { if (inflight.get(id) === fresh) inflight.delete(id); }).catch(() => undefined);
      req = fresh as Res;
    }
    const r = await req;
    if (r.error) setError(/relation|schema cache|does not exist|function/i.test(r.error.message) ? "Database not updated yet. Run supabase/schema_v2.sql in the Supabase SQL Editor." : r.error.message);
    else { setData(r.data as T); setCount(r.count ?? null); setError(null); }
    setLoading(false);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const reload = useCallback(() => run(false), [run]);
  useEffect(() => { void run(true); }, [run]);
  return { data, error, loading, reload, count };
}

export function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => { const id = setTimeout(() => setV(value), ms); return () => clearTimeout(id); }, [value, ms]);
  return v;
}
// Server-side search + filters + "load more" pagination. Search text is debounced and sent to the database (ilike on `cols`).
export function usePaged<T>(o: { table: string; select?: string; cols: string[]; search: string; eq?: Record<string, string>; where?: [string, "gt" | "gte" | "lt" | "lte", string | number][]; order: string; asc?: boolean; size?: number }) {
  const [pages, setPages] = useState(1);
  const size = o.size ?? 8, term = useDebounced(o.search.trim()), eqKey = JSON.stringify([o.eq ?? {}, o.where ?? []]);
  useEffect(() => { setPages(1); }, [term, eqKey]);
  const q = useQuery<T[]>(() => withDb((sb) => {
    let r = sb.from(o.table).select(o.select ?? "*", { count: "exact" });
    const safe = term.replace(/[%,()*\\]/g, " ").trim();
    if (safe) r = r.or(o.cols.map((c) => `${c}.ilike.%${safe}%`).join(","));
    for (const [k, v] of Object.entries(o.eq ?? {})) if (v) r = r.eq(k, v);
    for (const [k, op, v] of o.where ?? []) r = r[op](k, v);
    return r.order(o.order, { ascending: o.asc ?? true }).range(0, pages * size - 1);
  }), `${o.table}|${term}|${eqKey}|${pages}`);
  const shown = q.data?.length ?? 0;
  return { ...q, hasMore: (q.count ?? 0) > shown, more: () => setPages((n) => n + 1), term };
}
