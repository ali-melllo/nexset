"use client";
import T from "@/components/T";
import { Input } from "@/components/ui/input";
import FormSelect from "@/components/FormSelect";
import { useT } from "@/lib/useT";
import Link from "next/link";
import { useRef, useState } from "react";
import { BadgeCheck, Bell, Camera, QrCode, Flame, LogOut, Pencil, Trash2 } from "lucide-react";
import { learnStats } from "@/lib/learn";
import { usePush } from "@/lib/push";
import Avatar from "@/components/Avatar";
import InstallButton from "@/components/InstallButton";
import Sheet from "@/components/Sheet";
import { HeadingSkeleton, ListSkeleton } from "@/components/Skeletons";
import { useQuery, withDb, type EventRow, type RegRow } from "@/lib/data";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { uploadImage } from "@/lib/upload";
import { useStore, type Role } from "@/lib/store";
import { CARD, fmtDate } from "@/lib/ui";
import { cn } from "@/lib/utils";

const ROLES: Role[] = ["Setter", "Outside Hitter", "Opposite", "Middle Blocker", "Libero", "Flexible"];
const COLORS = ["#1f5fd1", "#f5b800", "#16a34a", "#db2777", "#7c3aed", "#0891b2", "#ea580c", "#475569"];
type MyReg = RegRow & { events: Pick<EventRow, "id" | "title" | "starts_at"> | null };

export default function Profile() {
  const tl = useT();
  const tz = useT();
  const t = useT();
  const { s, me, refresh } = useStore();
  const { signOut } = useAuth();
  const regs = useQuery<MyReg[]>(() => withDb((sb) => sb.from("event_registrations").select("*, events(id,title,starts_at)").eq("player_id", me).neq("status", "cancelled")), `my-regs-${me}`);
  const lp = useQuery<{ item_id: string; done: number[] }[]>(() => withDb((sb) => sb.from("learn_progress").select("item_id,done").eq("player_id", me)), `lp-${me}`);
  const joinedGames = useQuery<null>(() => withDb((sb) => sb.from("game_players").select("game_id", { count: "exact", head: true }).eq("player_id", me)), `my-games-${me}`);
  const push = usePush(me);
  const [open, setOpen] = useState(false);
  const PV = { stats: true, teams: true, bio: true, city: true };
  const [f, setF] = useState({ nick: "", bio: "", city: "", country: "", full_name: "", role: "Flexible" as Role, number: 1, color: COLORS[0], avatar: null as string | null, clear: false, privacy: PV });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const p = s?.players.find((x) => x.id === me);
  if (!s || !p) return <div className="mx-auto max-w-3xl"><HeadingSkeleton /><div className="mt-4"><ListSkeleton count={3} className="h-32" /></div></div>;

  const rank = [...s.players].sort((a, b) => b.wins - a.wins).findIndex((x) => x.id === me) + 1;
  const total = p.wins + p.losses, winRate = total ? Math.round((p.wins / total) * 100) : 0;

  const edit = () => { setF({ nick: p.nick, bio: p.bio ?? "", city: p.city ?? "", country: p.country ?? "", full_name: p.full_name ?? "", role: p.role, number: p.number, color: p.color, avatar: p.avatar_url ?? null, clear: false, privacy: { ...PV, ...(p.privacy ?? {}) } }); setErr(null); setOpen(true); };
  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const img = e.target.files?.[0]; e.target.value = ""; if (!img) return;
    setBusy(true); setErr(null);
    try { const url = await uploadImage("avatar", img); setF((v) => ({ ...v, avatar: url, clear: false })); await refresh(); } catch (x) { setErr(x instanceof Error ? x.message : "Could not upload that image."); }
    setBusy(false);
  };
  const save = async () => {
    if (!supabase) return;
    const number = Math.round(f.number);
    if (!(number >= 1 && number <= 99)) { setErr("Jersey number must be between 1 and 99."); return; }
    setBusy(true); setErr(null);
    const { error } = await supabase.rpc("update_my_profile", { p_nick: f.nick, p_bio: f.bio, p_city: f.city, p_country: f.country, p_full_name: f.full_name, p_role: f.role, p_number: number, p_color: f.color, p_privacy: f.privacy, p_clear_avatar: f.clear });
    setBusy(false);
    if (error) { setErr(/function|schema cache/i.test(error.message) ? "Database not updated yet. Run supabase/schema_v4_security.sql." : error.message); return; }
    await refresh(); setOpen(false);
  };
  const preview = { name: p.name, color: f.color, avatar_url: f.clear ? null : f.avatar };

  return (
    <div className="mx-auto max-w-3xl pb-6">
      <div className="relative overflow-hidden rounded-3xl p-5 text-white" style={{ background: `linear-gradient(135deg, ${p.color}, #0b0b0e 130%)` }}>
        <span className="absolute -right-2 -top-5 text-9xl font-black text-white/10">{p.number}</span>
        <div className="relative flex items-center gap-4">
          <Avatar p={p} size={76} />
          <div className="min-w-0"><h1 className="truncate text-2xl font-bold">{p.name}</h1><p className="text-sm text-white/80">{p.nick ? `“${p.nick}” · ` : ""}{p.role} · #{p.number}</p><p className="text-xs text-white/70">{p.city ?? "Tehran"}</p></div>
        </div>
        {p.bio && <p className="relative mt-3 text-sm text-white/85">{p.bio}</p>}
        <div className="relative mt-4 flex flex-wrap gap-2"><button onClick={edit} className="flex items-center gap-2 rounded-full bg-white/20 px-4 py-2 text-xs font-semibold backdrop-blur active:scale-95"><Pencil size={14} />{t("Edit profile")}</button>{p.username && <Link href={`/u/${p.username}`} className="flex items-center gap-2 rounded-full bg-white/20 px-4 py-2 text-xs font-semibold backdrop-blur active:scale-95"><QrCode size={14} />{t("Public page and QR")}</Link>}</div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        {([["Rank", `#${rank}`], ["Win rate", `${winRate}%`], ["Streak", p.streak]] as const).map(([k, v]) => <div key={k} className={cn(CARD, "p-3")}><div className="text-xl font-bold">{v}</div><div className="text-[11px] text-mute">{k}</div></div>)}
      </div>
      <div className={cn(CARD, "mt-2 grid grid-cols-4 gap-2 p-4 text-center text-xs")}>
        {([["Games", p.games], ["Wins", p.wins], ["Losses", p.losses], ["MVP", p.mvps]] as const).map(([k, v]) => <div key={k}><div className="text-lg font-bold">{v}</div><div className="text-mute">{k}</div></div>)}
      </div>
      <div className={cn(CARD, "mt-2 flex items-center justify-between p-4 text-sm")}><span className="flex items-center gap-2 text-mute"><Flame size={16} />{t("Games joined")}</span><b>{joinedGames.count ?? 0}</b></div>

      <h2 className="mb-2 mt-6 text-lg font-bold">{t("My events")}</h2>
      {regs.loading ? <ListSkeleton count={1} className="h-16" /> : (regs.data ?? []).length === 0 ? <p className="text-sm text-mute">{tl("You have not joined an event yet.")}{" "}<Link href="/events" className="text-brand">{t("Browse events")}</Link></p> : (
        <ul className="space-y-2">{(regs.data ?? []).map((r) => r.events && (
          <li key={r.id}><Link href={`/events/${r.events.id}`} className={cn(CARD, "flex items-center justify-between p-3 text-sm")}><span><b>{r.events.title}</b><span className="block text-xs text-mute">{fmtDate(r.events.starts_at)}</span></span>
            <span className={cn("rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase", r.payment_status === "paid" ? "bg-ok/20 text-ok" : "bg-gold/25")}>{r.payment_status === "paid" ? "confirmed" : r.payment_status}</span></Link></li>
        ))}</ul>
      )}

      <h2 className="mb-2 mt-6 text-lg font-bold">{t("Learning")}</h2>
      {(() => { const ls = learnStats(lp.data ?? []); return (
        <Link href="/learn" className={cn(CARD, "block p-4")}><div className="mb-2 flex justify-between text-xs"><span className="text-mute">{ls.done} of {ls.total} steps done</span><span className="font-semibold">{ls.pct}%</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-brand transition-all" style={{ width: `${ls.pct}%` }} /></div><p className="mt-2 text-xs text-mute">{ls.items} sessions completed. Keep training!</p></Link>); })()}

      <h2 className="mb-2 mt-6 text-lg font-bold">{tz("Team manager")}</h2>
      <Link href="/auth-team" className={cn(CARD, "flex items-center gap-3 p-4 text-sm")}><BadgeCheck className="text-brand" size={20} /><span className="flex-1"><b>{tz("Register or manage your team")}</b><span className="block text-xs text-mute">{tl("Become a manager in four steps.")}</span></span></Link>

      <h2 className="mb-2 mt-6 text-lg font-bold">{t("Notifications")}</h2>
      <div className={cn(CARD, "flex items-center gap-3 p-4 text-sm")}>
        <Bell size={20} className="shrink-0 text-brand" />
        <span className="flex-1 text-xs text-mute">{push.state === "unsupported" ? "This browser does not support push notifications. On iPhone, add the app to your Home Screen first." : push.state === "nokey" ? "Notifications are not configured yet." : push.state === "denied" ? "Notifications are blocked. Allow them in your browser settings." : push.state === "on" ? "You will be notified when a game is confirmed." : "Get a message when a game is confirmed."}</span>
        {(push.state === "off" || push.state === "on") && <button onClick={() => void (push.state === "on" ? push.disable() : push.enable())} disabled={push.busy} className={cn("rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-60", push.state === "on" ? "border border-line" : "bg-brand text-white")}>{push.state === "on" ? "Turn off" : "Turn on"}</button>}
      </div>

      <div className="mt-6 space-y-2"><InstallButton className="w-full" />
        <button onClick={() => void signOut()} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line py-3 text-sm text-mute"><LogOut size={16} />{tl("Log out")}</button></div>

      <Sheet open={open} onClose={() => setOpen(false)} title={tl("Edit profile")}>
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <Avatar p={preview} size={72} />
            <div className="flex flex-wrap gap-2">
              <button onClick={() => file.current?.click()} className="flex items-center gap-1.5 rounded-full border border-line px-3.5 py-2 text-xs font-semibold"><Camera size={14} />{tl("Upload photo")}</button>
              {(f.avatar && !f.clear) && <button onClick={() => setF({ ...f, avatar: null, clear: true })} className="flex items-center gap-1.5 rounded-full border border-line px-3.5 py-2 text-xs text-mute"><Trash2 size={14} />{t("Remove")}</button>}
              <input ref={file} type="file" accept="image/*" hidden onChange={(e) => void pick(e)} />
            </div>
          </div>
          <div><div className="mb-1.5 text-xs text-mute">{t("Avatar color")}</div><div className="flex gap-2">{COLORS.map((c) => <button key={c} aria-label={`Color ${c}`} aria-pressed={f.color === c} onClick={() => setF({ ...f, color: c })} className={cn("size-8 rounded-full ring-offset-2 ring-offset-surface", f.color === c && "ring-2 ring-ink")} style={{ background: c }} />)}</div></div>
          {([["Full name", "full_name", 60], ["Nickname", "nick", 20], ["Country", "country", 56], ["City", "city", 40]] as const).map(([l, k, max]) => <label key={k} className="block text-xs text-mute">{tl(l)}<Input value={f[k]} maxLength={max} onChange={(e) => setF({ ...f, [k]: e.target.value })} className="mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2.5 text-sm text-ink outline-none focus:border-brand" /></label>)}
          <label className="block text-xs text-mute">{tl("About you")}<textarea value={f.bio} maxLength={140} rows={3} onChange={(e) => setF({ ...f, bio: e.target.value })} className="mt-1 w-full resize-none rounded-xl border border-line bg-bg px-3 py-2.5 text-sm text-ink outline-none focus:border-brand" /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs text-mute">{tl("Role")}<FormSelect value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as Role })} className="mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2.5 text-sm text-ink">{ROLES.map((r) => <option key={r}>{r}</option>)}</FormSelect></label>
            <label className="block text-xs text-mute">{tl("Jersey number")}<Input type="number" min={1} max={99} value={f.number} onChange={(e) => setF({ ...f, number: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2.5 text-sm text-ink outline-none focus:border-brand" /></label>
          </div>
          <div><div className="mb-1.5 text-xs text-mute">{t("Public profile privacy")}</div><div className="grid grid-cols-2 gap-2">{([["stats", "Stats"], ["teams", "Teams"], ["bio", "Bio"], ["city", "City"]] as const).map(([k, l]) => <button key={k} type="button" role="switch" aria-checked={f.privacy[k]} onClick={() => setF({ ...f, privacy: { ...f.privacy, [k]: !f.privacy[k] } })} className={cn("flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium", f.privacy[k] ? "border-brand/50 bg-brand/10" : "border-line text-mute")}>{tl("Show")}{" "}{l}<span>{f.privacy[k] ? "On" : "Off"}</span></button>)}</div></div>
          {err && <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-500"><T>{err}</T></p>}
          <button onClick={() => void save()} disabled={busy} className="w-full rounded-2xl bg-brand py-3.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Saving…" : "Save changes"}</button>
        </div>
      </Sheet>
    </div>
  );
}
