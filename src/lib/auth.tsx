"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { emailOf } from "@/lib/authEmail";
import { supabase } from "@/lib/supabase";

export interface AuthUser { id: string; username: string }
export interface SignupInput { username: string; password: string; full_name: string; country: string; city: string; role: string; number: number; bio: string; privacy: { stats: boolean; teams: boolean; bio: boolean; city: boolean } }
interface Ctx {
  user: AuthUser | null; loading: boolean;
  signIn: (u: string, p: string) => Promise<string | null>;
  signUp: (input: SignupInput) => Promise<string | null>;
  signOut: () => Promise<void>;
}
const AuthCtx = createContext<Ctx | null>(null);
const post = (url: string, body: unknown) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

// Identity comes from a Supabase Auth session (verified by the server on every request). Nothing in localStorage is trusted.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const sb = supabase; if (!sb) { setLoading(false); return; }
    const load = async (uid?: string) => {
      if (!uid) { setUser(null); setLoading(false); return; }
      const { data } = await sb.from("players").select("id,name,username").eq("user_id", uid).maybeSingle();
      const p = data as { id: string; name: string; username: string | null } | null;
      setUser(p ? { id: p.id, username: p.username ?? p.name } : null); setLoading(false);
    };
    void sb.auth.getSession().then(({ data }) => load(data.session?.user.id));
    const { data: sub } = sb.auth.onAuthStateChange((_e, sess) => { setTimeout(() => void load(sess?.user.id), 0); });
    return () => sub.subscription.unsubscribe();
  }, []);

  const signIn = useCallback(async (u: string, p: string) => {
    if (!supabase) return "Supabase is not configured.";
    const email = emailOf(u);
    let { error } = await supabase.auth.signInWithPassword({ email, password: p });
    if (error) { // accounts from before Supabase Auth are migrated on their first login
      const r = await post("/api/auth/claim", { username: u, password: p });
      if (r.status === 429) return ((await r.json()) as { error: string }).error;
      if (r.ok) ({ error } = await supabase.auth.signInWithPassword({ email, password: p }));
    }
    return error ? "Wrong username or password." : null;
  }, []);
  const signUp = useCallback(async (input: SignupInput) => {
    const r = await post("/api/auth/signup", input);
    if (!r.ok) return ((await r.json().catch(() => ({}))) as { error?: string }).error ?? "Could not create the account.";
    return signIn(input.username, input.password);
  }, [signIn]);
  const signOut = useCallback(async () => { await supabase?.auth.signOut(); setUser(null); }, []);
  const value = useMemo(() => ({ user, loading, signIn, signUp, signOut }), [user, loading, signIn, signUp, signOut]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth(): Ctx {
  const c = useContext(AuthCtx);
  if (!c) throw new Error("useAuth must be used inside AuthProvider");
  return c;
}
