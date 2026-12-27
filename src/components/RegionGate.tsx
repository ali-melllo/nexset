"use client";
import T from "@/components/T";
import { useT } from "@/lib/useT";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { ShieldAlert } from "lucide-react";
import BallMark from "@/components/BallMark";

const SUPA = process.env.NEXT_PUBLIC_SUPABASE_URL, KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

// Blocked regions are handled on the server (src/middleware.ts, using Vercel's x-vercel-ip-country-region header).
// This gate only covers the other VPN case: the region is allowed, but the database cannot be reached from the user's network.
export default function RegionGate({ children }: { children: ReactNode }) {
  const tz = useT();
  const [state, setState] = useState<"checking" | "ok" | "blocked">(SUPA ? "checking" : "ok");
  const check = useCallback(async () => {
    if (!SUPA) { setState("ok"); return; }
    setState("checking");
    try { await fetch(`${SUPA}/auth/v1/health`, { headers: { apikey: KEY }, signal: AbortSignal.timeout(7000) }); setState("ok"); }
    catch { setState("blocked"); }
  }, []);
  useEffect(() => { void check(); }, [check]);
  if (state === "ok") return <>{children}</>;
  if (state === "checking") return <div className="grid min-h-dvh place-items-center animate-bounce"><motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1.2, ease: "linear" }}><BallMark size={56} /></motion.div></div>;
  return (
    <div className="grid min-h-dvh place-items-center bg-bg p-5">
      <div className="w-full max-w-md rounded-3xl border border-line bg-surface p-6 shadow-xl">
        <ShieldAlert className="text-gold" size={36} />
        <h1 className="mt-3 text-2xl font-bold">{tz("We could not reach our servers")}</h1>
        <p className="mt-2 text-sm text-mute"><T>{"Your network may be blocking the connection. Turn on a VPN, or check your internet, and try again."}</T></p>
        <button onClick={() => void check()} className="mt-6 w-full rounded-2xl bg-brand py-3.5 text-sm font-semibold text-white active:scale-95">{tz("Try again")}</button>
      </div>
    </div>
  );
}
