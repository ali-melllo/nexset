"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase, NOT_CONFIGURED } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";

export type Role = "Setter" | "Outside Hitter" | "Opposite" | "Middle Blocker" | "Libero" | "Flexible";
export interface Player { id: string; name: string; nick: string; number: number; role: Role; color: string; games: number; wins: number; losses: number; mvps: number; streak: number; avatar_url?: string | null; bio?: string; city?: string; country?: string; full_name?: string; username?: string | null; privacy?: { stats: boolean; teams: boolean; bio: boolean; city: boolean } }
export interface State { players: Player[] }

interface Ctx { s: State | null; error: string | null; me: string; refresh: () => Promise<void> }
const StoreCtx = createContext<Ctx | null>(null);

// The crew (all players) and who you are. Games, courts and scores live in lib/games.ts, per game.
export function StoreProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [s, setS] = useState<State | null>(null);
  const [error, setError] = useState<string | null>(supabase ? null : NOT_CONFIGURED);
  const me = user?.id ?? "";

  const load = useCallback(async () => {
    if (!supabase || !user) return;
    const r = await supabase.from("players").select("*").order("name");
    if (r.error) { setError(r.error.message); return; }
    setS({ players: (r.data ?? []) as Player[] }); setError(null);
  }, [user]);

  useEffect(() => { if (!user) { setS(null); return; } void load(); }, [user, load]);

  const value = useMemo<Ctx>(() => ({ s, error, me, refresh: load }), [s, error, me, load]);
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore(): Ctx {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("useStore must be used inside StoreProvider");
  return c;
}
