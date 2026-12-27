"use client";
import Media from "@/components/Media";
import { useT } from "@/lib/useT";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Share2 } from "lucide-react";
import Avatar from "@/components/Avatar";
import { HeadingSkeleton, ListSkeleton } from "@/components/Skeletons";
import { useQuery, withDb } from "@/lib/data";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/utils";

interface Pub { username: string; name: string; avatar_url: string | null; color: string; number: number; role: string; nick: string; bio: string | null; city: string | null; country: string | null; is_manager: boolean;
  stats: { games: number; wins: number; losses: number; mvps: number; streak: number } | null; teams: { id: string; name: string; tag: string; color: string }[] | null }

// Public page: respects the player's privacy switches (enforced in the database function, not here).
export default function PublicProfile() {
  const tl = useT();
  const tz = useT();
  const { username } = useParams<{ username: string }>();
  const q = useQuery<Pub | null>(() => withDb((sb) => sb.rpc("public_profile", { p_username: username })), `pub-${username}`);
  const [qr, setQr] = useState("");
  useEffect(() => { void QRCode.toDataURL(`${window.location.origin}/u/${username}`, { margin: 1, width: 220, color: { dark: "#0b0b0e", light: "#ffffff" } }).then(setQr); }, [username]);
  if (q.loading) return <div className="mx-auto max-w-md p-4"><HeadingSkeleton /><div className="mt-4"><ListSkeleton count={2} className="h-32" /></div></div>;
  const p = q.data;
  if (!p) return <div className="mx-auto max-w-md p-6 text-center"><p className="font-semibold">{tz("Player not found")}</p><Link href="/" className="mt-3 inline-block text-sm text-brand">{tl("Back home")}</Link></div>;
  const share = async () => { const url = window.location.href; if (navigator.share) await navigator.share({ title: p.name, url }).catch(() => undefined); else await navigator.clipboard.writeText(url); };
  const rate = p.stats && p.stats.wins + p.stats.losses ? Math.round((p.stats.wins / (p.stats.wins + p.stats.losses)) * 100) : 0;
  return (
    <div className="mx-auto max-w-md p-4 pb-10">
      <div className="relative overflow-hidden rounded-3xl p-5 text-white" style={{ background: `linear-gradient(135deg, ${p.color}, #0b0b0e 130%)` }}>
        <span className="absolute -right-2 -top-5 text-9xl font-black text-white/10">{p.number}</span>
        <div className="relative flex items-center gap-4"><Avatar p={p} size={72} /><div className="min-w-0"><h1 className="truncate text-2xl font-bold">{p.name}</h1><p className="text-sm text-white/80">@{p.username}{p.nick ? ` · “${p.nick}”` : ""}</p><p className="text-xs text-white/70">{p.role} · #{p.number}{p.city ? ` · ${[p.city, p.country].filter(Boolean).join(", ")}` : ""}</p></div></div>
        {p.is_manager && <span className="relative mt-3 inline-block rounded-full bg-gold px-3 py-1 text-[11px] font-bold uppercase text-black">{tz("Team manager")}</span>}
        {p.bio && <p className="relative mt-3 text-sm text-white/85">{p.bio}</p>}
      </div>
      {p.stats && <div className={cn(CARD, "mt-3 grid grid-cols-5 gap-2 p-4 text-center text-xs")}>{([["Games", p.stats.games], ["Wins", p.stats.wins], ["Win %", rate], ["MVP", p.stats.mvps], ["Streak", p.stats.streak]] as const).map(([k, v]) => <div key={k}><div className="text-lg font-bold">{v}</div><div className="text-mute">{k}</div></div>)}</div>}
      {p.teams && p.teams.length > 0 && <><h2 className="mb-2 mt-5 font-semibold">{tz("Teams")}</h2><div className="space-y-2">{p.teams.map((t) => <Link key={t.id} href={`/teams/${t.id}`} className={cn(CARD, "flex items-center gap-3 p-3")}><span className="grid size-10 place-items-center rounded-xl text-xs font-black text-white" style={{ background: t.color }}>{t.tag}</span><span className="font-semibold">{t.name}</span></Link>)}</div></>}
      <div className={cn(CARD, "mt-5 flex flex-col items-center gap-3 p-5")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {qr && <Media decoding="async" src={qr} alt={`QR code for ${p.name}`} width={180} height={180} className="rounded-xl" />}
        <button onClick={() => void share()} className="flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white"><Share2 size={16} />{tl("Share this profile")}</button>
      </div>
    </div>
  );
}
