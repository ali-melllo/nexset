"use client";
import { useEffect, useState } from "react";

export interface BIP extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }> }
// The browser fires beforeinstallprompt once, early. It is captured here (imported by PwaRegister on every page) and kept for later.
let deferred: BIP | null = null;
const subs = new Set<() => void>();
const notify = () => subs.forEach((f) => f());
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e as BIP; notify(); });
  window.addEventListener("appinstalled", () => { deferred = null; notify(); });
}

export function usePwaInstall() {
  const [, tick] = useState(0);
  const [env, setEnv] = useState({ ios: false, android: false, installed: false });
  useEffect(() => {
    const ua = navigator.userAgent;
    setEnv({
      ios: /iPad|iPhone|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1), android: /Android/i.test(ua),
      installed: window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true,
    });
    const f = () => tick((n) => n + 1); subs.add(f); return () => { subs.delete(f); };
  }, []);
  const install = async () => {
    if (!deferred) return false;
    await deferred.prompt(); const r = await deferred.userChoice; deferred = null; notify();
    return r.outcome === "accepted";
  };
  return { canInstall: deferred !== null, install, isIOS: env.ios, isAndroid: env.android, installed: env.installed };
}
