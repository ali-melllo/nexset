"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const toKey = (s: string) => { const r = atob((s + "=".repeat((4 - (s.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(r, (c) => c.charCodeAt(0)); };
export type PushState = "unsupported" | "nokey" | "denied" | "off" | "on";

export function usePush(playerId: string) {
  const [state, setState] = useState<PushState>("off");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return setState("unsupported");
      if (!KEY) return setState("nokey");
      if (Notification.permission === "denied") return setState("denied");
      const reg = await navigator.serviceWorker.getRegistration();
      setState((await reg?.pushManager.getSubscription()) ? "on" : "off");
    })();
  }, []);
  const enable = useCallback(async () => {
    if (!KEY || !supabase) return;
    setBusy(true);
    try {
      if ((await Notification.requestPermission()) !== "granted") { setState("denied"); return; }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(KEY) as BufferSource });
      const j = sub.toJSON();
      await supabase.rpc("save_push", { p_endpoint: j.endpoint, p_p256dh: j.keys?.p256dh, p_auth: j.keys?.auth });
      setState("on");
    } catch { setState("off"); } finally { setBusy(false); }
  }, [playerId]);
  const disable = useCallback(async () => {
    setBusy(true);
    try {
      const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
      if (sub) { await supabase?.rpc("drop_push", { p_endpoint: sub.endpoint }); await sub.unsubscribe(); }
      setState("off");
    } finally { setBusy(false); }
  }, []);
  return { state, busy, enable, disable };
}
