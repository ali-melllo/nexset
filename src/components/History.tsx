"use client";
import T from "@/components/T";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CalendarCheck, ChevronRight, Swords } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { useT } from "@/lib/useT";

interface Item { key: string; href: string; title: string; at: Date; detail: string; status: string }
export default function History() {
  const t = useT(), { user } = useAuth(), [tab, setTab] = useState<"bookings" | "games">("bookings");
  const [data, setData] = useState<{ games: Item[]; bookings: Item[] } | null>(null);
  const uid = user?.id;
  useEffect(() => { if (!uid || !supabase) return; const sb = supabase; void (async () => {
    const [mine, booked] = await Promise.all([sb.from("game_players").select("game_id").eq("player_id", uid), sb.rpc("my_bookings")]);
    const g = (await sb.from("game_cards").select("id,spot_name,format,starts_at,status").in("id", (mine.data ?? []).map((x) => x.game_id)).order("starts_at", { ascending: false }).limit(20)).data ?? [];
    const b = (booked.data ?? []) as { id: string; spot: string; spot_id: string; day: string; start_hour: number; hours: number; payment_status: string }[];
    setData({ games: g.map((x) => ({ key: x.id, href: `/games/${x.id}`, title: x.spot_name, at: new Date(x.starts_at), detail: x.format, status: x.status })),
      bookings: b.map((x) => ({ key: x.id, href: `/spots/${x.spot_id}`, title: x.spot, at: new Date(`${x.day}T${String(x.start_hour).padStart(2, "0")}:00`), detail: `${x.hours}h`, status: x.payment_status })) });
  })(); }, [uid]);
  if (!uid) return null;
  const lang = typeof document === "undefined" ? "en" : document.documentElement.lang;
  return (<section className="mx-auto mt-6 max-w-3xl space-y-3">
    <div role="tablist" className="grid grid-cols-2 gap-1 rounded-2xl border border-line p-1">
      {(["bookings", "games"] as const).map((k) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold ${tab === k ? "bg-brand text-white" : "text-mute"}`}>{k === "games" ? <Swords size={16} /> : <CalendarCheck size={16} />}{t(k === "games" ? "My games" : "My bookings")}{data && <span className="rounded-full bg-black/20 px-2 text-xs">{data[k].length}</span>}</button>)}
    </div>
    {!data ? [0, 1, 2].map((i) => <div key={i} className="h-20 animate-pulse rounded-2xl bg-brand/10" />) : !data[tab].length ? <p className="rounded-2xl border border-dashed border-line p-8 text-center text-sm">{t("Nothing here yet.")}</p> :
      data[tab].map((i) => <Link key={i.key} href={i.href} className="flex items-center gap-3 rounded-2xl border border-line bg-bg p-3 shadow-md transition hover:-translate-y-0.5">
        <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-brand/15 text-center leading-none"><b className="text-xl">{i.at.getDate()}</b><span className="text-[10px]">{i.at.toLocaleDateString(lang, { month: "short", calendar: "gregory" })}</span></span>
        <span className="min-w-0 flex-1"><b className="block truncate"><T>{i.title}</T></b><span className="text-xs text-mute">{i.at.toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" })} · {i.detail}</span></span>
        <span className="rounded-full border border-line px-2 py-1 text-[10px] uppercase">{t(i.status)}</span><ChevronRight size={16} className="rtl:rotate-180" />
      </Link>)}
  </section>);
}
