"use client";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LocateFixed, MapPin, Navigation, Plus, Star } from "lucide-react";
import CreateGameSheet from "@/components/CreateGameSheet";
import LeafletMap, { type MapHandle, type Pin } from "@/components/LeafletMap";
import { MyBookings } from "@/components/Booking";
import { Chips, MoreButton, SearchBar } from "@/components/SearchBar";
import { Pill, spotChips } from "@/components/SpotInfo";
import Skeleton from "@/components/Skeleton";
import { HeadingSkeleton } from "@/components/Skeletons";
import { artUri } from "@/lib/art";
import { useQuery, withDb } from "@/lib/data";
import { entryLabel, navUrl, useLive, type SpotCard } from "@/lib/games";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/utils";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
const km = (a: [number, number], b: [number, number]) => { const r = Math.PI / 180, d = Math.sin(((b[0] - a[0]) * r) / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(((b[1] - a[1]) * r) / 2) ** 2; return 12742 * Math.asin(Math.sqrt(d)); };
const popup = (s: SpotCard) => `<div class="vc-pop"><img src="${esc(s.image_url ?? artUri(s.id))}" alt="${esc(s.name)}"/><div class="vc-pop-body"><div class="vc-pop-title">${esc(s.name)}</div><div class="vc-pop-sub">${esc(s.area)} · ★ ${s.rating}</div>
<div class="vc-chips"><span>${s.environment === "indoor" ? "Indoor" : "Outdoor"}</span><span>${esc(entryLabel(s.price_toman))}</span><span class="alt">${s.open_games} game${s.open_games === 1 ? "" : "s"}</span></div>
<div class="vc-acts"><button class="mk" data-act="create" data-id="${esc(s.id)}">Create game</button><button data-act="open" data-id="${esc(s.id)}">Details</button><a class="go" href="${navUrl(s.lat, s.lng)}" target="_blank" rel="noopener">Navigate</a></div></div></div>`;

function Spots() {
  const router = useRouter(), params = useSearchParams(), focus = params.get("spot");
  const q = useQuery<SpotCard[]>(() => withDb((sb) => sb.from("spot_cards").select("*").order("name")), "spot-cards");
  useLive([{ table: "spot_games" }], () => void q.reload(), "spots-map");
  const [search, setSearch] = useState(""), [env, setEnv] = useState(""), [entry, setEntry] = useState(""), [hasGames, setHasGames] = useState(""), [shown, setShown] = useState(6);
  const [me, setMe] = useState<[number, number] | null>(null), [geoErr, setGeoErr] = useState<string | null>(null), [create, setCreate] = useState<string | null | false>(false);
  const map = useRef<MapHandle>(null), box = useRef<HTMLDivElement>(null);
  useEffect(() => setShown(6), [search, env, entry, hasGames]);

  const list = useMemo(() => {
    const t = search.trim().toLowerCase();
    const rows = (q.data ?? []).filter((s) => (!t || `${s.name} ${s.area} ${s.description}`.toLowerCase().includes(t)) && (!env || s.environment === env) && (!entry || s.entry === entry) && (!hasGames || s.open_games > 0));
    return me ? [...rows].sort((a, b) => km(me, [a.lat, a.lng]) - km(me, [b.lat, b.lng])) : rows;
  }, [q.data, search, env, entry, hasGames, me]);
  const pins = useMemo<Pin[]>(() => list.map((s) => ({ id: s.id, lat: s.lat, lng: s.lng, title: s.name, html: popup(s), badge: s.open_games })), [list]);

  const show = useCallback((id: string) => { box.current?.scrollIntoView({ behavior: "smooth", block: "center" }); map.current?.show(id); }, []);
  const didFocus = useRef(false);
  useEffect(() => { if (!focus || didFocus.current || pins.length === 0) return; didFocus.current = true; const t = setTimeout(() => show(focus), 700); return () => clearTimeout(t); }, [focus, pins, show]);
  const onAction = useCallback((act: string, id: string) => { if (act === "create") setCreate(id); if (act === "open") router.push(`/spots/${id}`); }, [router]);
  const locate = async () => { setGeoErr(null); const e = await map.current?.locate(); if (e) setGeoErr(e); else navigator.geolocation.getCurrentPosition((p) => setMe([p.coords.latitude, p.coords.longitude])); };

  if (q.loading) return <div className="mx-auto max-w-4xl"><HeadingSkeleton /><Skeleton className="mt-4 h-[50dvh] rounded-3xl" /></div>;
  return (
    <div className="mx-auto max-w-4xl pb-6">
      <div className="flex items-end justify-between gap-3"><div><h1 className="text-2xl font-bold">Spots</h1><p className="text-sm text-mute">Courts around Tehran. Tap a pin to see it, join a game or create one.</p></div>
        <button onClick={() => void locate()} className="flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-2 text-xs font-semibold"><LocateFixed size={14} />Near me</button></div>
      {geoErr && <p role="alert" className="mt-2 rounded-xl bg-gold/25 p-2.5 text-xs">{geoErr}</p>}
      {q.error && <p role="alert" className="mt-3 rounded-xl bg-gold/25 p-3 text-sm">{/spot_cards|relation|schema cache/i.test(q.error) ? "Database not updated yet. Run supabase/schema_v5_games.sql in the Supabase SQL Editor." : q.error}</p>}
      <div ref={box} className="relative z-0 mt-4 overflow-hidden rounded-3xl border border-line shadow-lg"><LeafletMap ref={map} pins={pins} onAction={onAction} className="h-[56dvh] min-h-[22rem] w-full bg-line" label="Map of volleyball spots in Tehran" /></div>
      <div className="mt-6 space-y-2">
        <SearchBar value={search} onChange={setSearch} placeholder="Search spots, areas…" />
        <Chips label="Place" value={env} onChange={setEnv} options={[["", "Any place"], ["indoor", "Indoor"], ["outdoor", "Outdoor"]]} />
        <Chips label="Entry" value={entry} onChange={setEntry} options={[["", "Any entry"], ["free", "Free"], ["paid", "Paid entry"]]} />
        <Chips label="Games" value={hasGames} onChange={setHasGames} options={[["", "All spots"], ["1", "With a game"]]} />
      </div>
      <div className="mb-3 mt-4 flex items-center justify-between"><h2 className="font-semibold">{me ? "Closest first" : "Spots"} ({list.length})</h2><button onClick={() => setCreate(null)} className="flex items-center gap-1.5 rounded-full bg-brand px-3.5 py-2 text-xs font-semibold text-white"><Plus size={14} />Create game</button></div>
      {list.length === 0 ? <p className="rounded-2xl border border-line bg-surface p-5 text-center text-sm text-mute">No spots match these filters.</p> : (
        <div className="grid items-stretch gap-3 sm:grid-cols-2">
          {list.slice(0, shown).map((s) => (
            <div key={s.id} className={cn(CARD, "flex h-full flex-col overflow-hidden")}>
              <Link href={`/spots/${s.id}`} className="relative block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.image_url ?? artUri(s.id)} alt="" className="h-28 w-full object-cover" />
                {s.open_games > 0 && <span className="absolute left-2 top-2"><Pill tone="gold">{s.open_games} game{s.open_games > 1 ? "s" : ""}</Pill></span>}
              </Link>
              <div className="flex flex-1 flex-col p-3">
                <div className="flex items-start justify-between gap-2"><Link href={`/spots/${s.id}`}><div className="font-semibold leading-tight">{s.name}</div><div className="text-xs text-mute">{s.area}{me ? ` · ${km(me, [s.lat, s.lng]).toFixed(1)} km` : ""}</div></Link>
                  <span className="flex items-center gap-1 text-xs font-semibold"><Star size={12} className="fill-gold text-gold" />{s.rating}</span></div>
                <div className="mt-2 flex flex-wrap gap-1.5">{spotChips(s)}</div>
                <div className="mt-auto grid grid-cols-3 gap-2 pt-3">
                  <button onClick={() => show(s.id)} className="flex items-center justify-center gap-1 rounded-xl border border-line py-2 text-xs font-semibold"><MapPin size={14} />On map</button>
                  <button onClick={() => setCreate(s.id)} className="flex items-center justify-center gap-1 rounded-xl bg-brand py-2 text-xs font-semibold text-white"><Plus size={14} />Game</button>
                  <a href={navUrl(s.lat, s.lng)} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-1 rounded-xl bg-gold py-2 text-xs font-semibold text-black"><Navigation size={14} />Go</a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <MoreButton show={list.length > shown} onClick={() => setShown((n) => n + 6)} />
      <MyBookings refreshKey={0} />
      <CreateGameSheet open={create !== false} spotId={create || null} onClose={() => setCreate(false)} />
    </div>
  );
}
export default function Page() { return <Suspense fallback={<div className="mx-auto max-w-4xl"><HeadingSkeleton /></div>}><Spots /></Suspense>; }
