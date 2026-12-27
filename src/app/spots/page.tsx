"use client";
import Media from "@/components/Media";
import { tr } from "@/lib/i18n";
import CardPhotos from "@/components/CardPhotos";
import { useT } from "@/lib/useT";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LocateFixed, MapPin, Navigation, Plus, Star, X } from "lucide-react";
import CreateGameSheet from "@/components/CreateGameSheet";
import LeafletMap, { type MapHandle, type Pin } from "@/components/LeafletMap";
import { MyBookings } from "@/components/Booking";
import { Chips, SearchBar } from "@/components/SearchBar";
import { Pill } from "@/components/SpotInfo";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
} from "@/components/ui/carousel";
import Skeleton from "@/components/Skeleton";
import { artUri } from "@/lib/art";
import { useQuery, withDb } from "@/lib/data";
import { entryLabel, navUrl, useLive, type SpotCard } from "@/lib/games";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/utils";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);

const km = (a: [number, number], b: [number, number]) => {
  const r = Math.PI / 180;
  const d =
    Math.sin(((b[0] - a[0]) * r) / 2) ** 2 +
    Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(((b[1] - a[1]) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(d));
};
const popup = (s: SpotCard) => {
  const img = esc(s.image_url ?? artUri(s.id));
  const name = esc(s.name);
  const area = esc(s.area);
  const id = esc(s.id);
  const env = s.environment === "indoor" ? "Indoor" : "Outdoor";
  const entry = esc(entryLabel(s.price_toman));
  const games = s.open_games;
  const gamesLabel = `${games} game${games === 1 ? "" : "s"}`;
  const badge =
    games > 0
      ? `<span class="absolute right-2 top-2 rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-white shadow">${gamesLabel}</span>`
      : "";

  return `
<div class="overflow-hidden rounded-2xl relative bg-surface text-ink shadow-2xl">
  <div className="absolute w-full z-20 bottom-0 h-20 rounded-t-2xl bg-linear-to-t from-bg to-transparent" />

  <div class="relative h-28 w-full">
    <Media decoding="async" src="${img}" alt="${name}" class="h-full w-full object-cover" />

    <span class="absolute left-2 top-2 rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold text-black shadow">${env}</span>
    ${badge}
  </div>
  <div class="space-y-1 p-3">
    <div class="flex items-baseline justify-between gap-2">
      <h3 class="truncate text-sm font-bold leading-tight">${name}</h3>
      <span class="shrink-0 text-gold text-xs font-semibold">★ ${s.rating}</span>
    </div>
    <p class="truncate text-[11px] text-mute">${area} · ${entry}</p>
    <div class="mt-2 grid grid-cols-3 gap-1.5">
      <button type="button" data-act="create" data-id="${id}" class="flex items-center justify-center gap-1 rounded-lg bg-brand py-1.5 text-[11px] font-semibold text-white active:scale-95">
        <svg class="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
        ${esc(tr(document.documentElement.lang, "Game"))}
      </button>
      <button type="button" data-act="open" data-id="${id}" class="rounded-lg border border-line py-1.5 text-[11px] font-semibold active:scale-95">
        ${esc(tr(document.documentElement.lang, "Details"))}
      </button>
      <a href="${esc(navUrl(s.lat, s.lng))}" target="_blank" rel="noopener" class="flex items-center justify-center gap-1 rounded-lg bg-gold py-1.5 text-[11px] font-semibold text-black active:scale-95">
        <svg class="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l19-9-9 19-2-8-8-2z"/></svg>
        ${esc(tr(document.documentElement.lang, "Go"))}
      </a>
    </div>
  </div>
</div>`;
};
const noScrollbar = "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

/* Skeleton that mirrors the real Spots layout: top search/filters card,
   full-screen map placeholder, bottom carousel of spot cards. */
function SpotsSkeleton() {
  return (
    <div className="fixed inset-0 isolate overflow-hidden bg-bg">
      {/* Map placeholder */}
      <div className="absolute inset-0 grid place-items-center">
        {/* <Skeleton className="absolute inset-0 rounded-none" /> */}
        {/* subtle pin placeholders scattered like real markers */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <Skeleton className="absolute left-[22%] top-[30%] size-9 rounded-full" />
          <Skeleton className="absolute left-[58%] top-[24%] size-9 rounded-full" />
          <Skeleton className="absolute left-[43%] top-[44%] size-9 rounded-full" />
          <Skeleton className="absolute left-[70%] top-[52%] size-9 rounded-full" />
          <Skeleton className="absolute left-[30%] top-[54%] size-9 rounded-full" />
        </div>
      </div>

      {/* Top overlay skeleton — matches the search+filters card */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="mx-auto max-w-3xl space-y-2 rounded-2xl border border-line bg-bg/85 p-3 shadow-xl backdrop-blur-xl">
          <div className="flex items-center gap-2">
            <Skeleton className="h-10 flex-1 rounded-xl" />
            <Skeleton className="size-10 shrink-0 rounded-full" />
            <Skeleton className="size-10 shrink-0 rounded-full" />
          </div>
          <div className="flex gap-2 overflow-hidden">
            <Skeleton className="h-8 w-28 shrink-0 rounded-full" />
            <Skeleton className="h-8 w-24 shrink-0 rounded-full" />
            <Skeleton className="h-8 w-24 shrink-0 rounded-full" />
          </div>
        </div>
      </div>

      {/* Bottom carousel skeleton — matches the 3-across spot cards */}
      <div className=" pointer-events-none w-full absolute inset-x-0 bottom-3 z-20 pb-[calc(5rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto w-full px-3">
          <div className=" flex w-full gap-3 overflow-hidden">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className={cn(
                  CARD,
                  "flex h-30 shrink-0 w-full overflow-hidden pl-0 sm:basis-1/2 lg:basis-1/3",
                  i === 1 && "hidden sm:flex",
                  i === 2 && "hidden lg:flex"
                )}
              >
                <Skeleton className="h-full w-24 shrink-0 rounded-none" />
                <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-2.5">
                  <Skeleton className="h-4 w-3/4 rounded-md" />
                  <Skeleton className="h-3 w-1/2 rounded-md" />
                  <Skeleton className="h-3 w-2/3 rounded-md" />
                  <div className="mt-auto grid grid-cols-3 gap-1.5 pt-2">
                    <Skeleton className="h-6 rounded-lg" />
                    <Skeleton className="h-6 rounded-lg" />
                    <Skeleton className="h-6 rounded-lg" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Spots() {
  const tq = useT();
  const tl = useT();
  const t = useT();
  const router = useRouter();
  const params = useSearchParams();
  const focus = params.get("spot");

  const q = useQuery<SpotCard[]>(
    () => withDb((sb) => sb.from("spot_cards").select("*").order("name")),
    "spot-cards"
  );
  useLive([{ table: "spot_games" }], () => void q.reload(), "spots-map");

  const [search, setSearch] = useState("");
  const [env, setEnv] = useState("");
  const [entry, setEntry] = useState("");
  const [hasGames, setHasGames] = useState("");
  const [me, setMe] = useState<[number, number] | null>(null);
  const [geoErr, setGeoErr] = useState<string | null>(null);
  const [create, setCreate] = useState<string | null | false>(false);
  const [bookings, setBookings] = useState(false);

  const map = useRef<MapHandle>(null);

  const list = useMemo(() => {
    const t = search.trim().toLowerCase();
    const rows = (q.data ?? []).filter(
      (s) =>
        (!t || `${s.name} ${s.area} ${s.description}`.toLowerCase().includes(t)) &&
        (!env || s.environment === env) &&
        (!entry || s.entry === entry) &&
        (!hasGames || s.open_games > 0)
    );
    return me ? [...rows].sort((a, b) => km(me, [a.lat, a.lng]) - km(me, [b.lat, b.lng])) : rows;
  }, [q.data, search, env, entry, hasGames, me]);

  const pins = useMemo<Pin[]>(
    () =>
      list.map((s) => ({
        id: s.id,
        lat: s.lat,
        lng: s.lng,
        title: s.name,
        html: popup(s),
        badge: s.open_games,
      })),
    [list]
  );

  const show = useCallback((id: string) => {
    map.current?.show(id);
  }, []);

  const didFocus = useRef(false);
  useEffect(() => {
    if (!focus || didFocus.current || pins.length === 0) return;
    didFocus.current = true;
    const t = window.setTimeout(() => show(focus), 700);
    return () => window.clearTimeout(t);
  }, [focus, pins, show]);

  const onAction = useCallback(
    (act: string, id: string) => {
      if (act === "create") setCreate(id);
      if (act === "open") router.push(`/spots/${id}`);
    },
    [router]
  );

  const locate = async () => {
    setGeoErr(null);
    const e = await map.current?.locate();
    if (e) setGeoErr(e);
    else navigator.geolocation.getCurrentPosition((p) => setMe([p.coords.latitude, p.coords.longitude]));
  };

  if (q.loading) return <SpotsSkeleton />;

  return (
    <div className="fixed inset-0 isolate overflow-hidden bg-bg">
      {/* Full-screen map */}
      <div className="absolute inset-0">
        <LeafletMap
          ref={map}
          pins={pins}
          onAction={onAction}
          className="h-full w-full"
          label={tq("Map of volleyball spots in Tehran")}
        />
      </div>

      {/* Top overlay: search + filters */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="pointer-events-auto mx-auto max-w-3xl space-y-2 rounded-2xl border border-line bg-bg/85 p-3 shadow-xl backdrop-blur-xl">
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <SearchBar value={search} onChange={setSearch} placeholder={t("Search spots, areas…")} />
            </div>
            <button
              type="button"
              onClick={() => void locate()}
              aria-label={tq("Near me")}
              className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink active:scale-95"
            >
              <LocateFixed size={16} />
            </button>
            <button
              type="button"
              onClick={() => setCreate(null)}
              aria-label={tq("Create game")}
              className="grid size-10 shrink-0 place-items-center rounded-full bg-brand text-white active:scale-95"
            >
              <Plus size={18} />
            </button>
          </div>

          <div className={`flex gap-2 overflow-x-auto pb-0.5 ${noScrollbar}`}>
            <div className="shrink-0">
              <Chips
                label={tq("Place")}
                value={env}
                onChange={setEnv}
                options={[["", "Any place"], ["indoor", "Indoor"], ["outdoor", "Outdoor"]]}
              />
            </div>
            <div className="shrink-0">
              <Chips
                label={tq("Entry")}
                value={entry}
                onChange={setEntry}
                options={[["", "Any entry"], ["free", "Free"], ["paid", "Paid entry"]]}
              />
            </div>
            <div className="shrink-0">
              <Chips
                label={tq("Games")}
                value={hasGames}
                onChange={setHasGames}
                options={[["", t("All spots")], ["1", t("With a game")]]}
              />
            </div>
          </div>
        </div>

        {geoErr && (
          <p role="alert" className="pointer-events-auto mx-auto mt-2 max-w-3xl rounded-xl bg-gold/25 p-2.5 text-xs backdrop-blur">
            {geoErr}
          </p>
        )}
        {q.error && (
          <p role="alert" className="pointer-events-auto mx-auto mt-2 max-w-3xl rounded-xl bg-gold/25 p-3 text-sm backdrop-blur">
            {/spot_cards|relation|schema cache/i.test(q.error)
              ? "Database not updated yet. Run supabase/schema_v5_games.sql in the Supabase SQL Editor."
              : q.error}
          </p>
        )}
      </div>

      {/* Bottom carousel */}
      <div className="pointer-events-none absolute inset-x-0 bottom-2 z-20 pb-[calc(5rem+env(safe-area-inset-bottom))]">
        <div className="pointer-events-auto mx-auto max-w-5xl px-3">
          {list.length === 0 ? (
            <p className="mx-auto max-w-sm rounded-2xl border border-line bg-surface/95 p-4 text-center text-sm text-mute shadow-xl backdrop-blur">
              {t("No spots match these filters.")}
            </p>
          ) : (
            <Carousel opts={{ align: "start", dragFree: true, containScroll: "trimSnaps" }} className="w-full">
              <CarouselContent className="-ml-3">
                {list.map((s) => (
                  <CarouselItem
                    key={s.id}
                    className="basis-[86%] pl-3 sm:basis-1/2 lg:basis-1/3"
                  >
                    <div data-tilt className={cn(CARD, "flex h-30 overflow-hidden")}>
                      <button
                        type="button"
                        onClick={() => show(s.id)}
                        aria-label={`Show ${s.name} on map`}
                        className="relative h-full w-24 shrink-0"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <CardPhotos images={s.images} fallback={s.image_url ?? artUri(s.id)} />
                        {s.open_games > 0 && (
                          <span className="absolute left-1.5 top-1.5">
                            <Pill tone="gold">{s.open_games}</Pill>
                          </span>
                        )}
                      </button>

                      <div className="flex min-w-0 flex-1 flex-col p-2.5">
                        <Link href={`/spots/${s.id}`} className="min-w-0">
                          <div className="truncate text-sm font-semibold leading-tight">{s.name}</div>
                          <div className="truncate text-[11px] text-mute">
                            {s.area}
                            {me ? ` · ${km(me, [s.lat, s.lng]).toFixed(1)} km` : ""}
                          </div>
                        </Link>

                        <div className="mt-1 flex items-center gap-2 text-[11px] text-mute">
                          <span className="flex shrink-0 items-center gap-1 font-semibold text-ink">
                            <Star size={11} className="fill-gold text-gold" />
                            {s.rating}
                          </span>
                          <span className="truncate">
                            {s.environment === "indoor" ? "Indoor" : "Outdoor"} ·{" "}
                            {entryLabel(s.price_toman)}
                          </span>
                        </div>

                        <div className="mt-auto grid grid-cols-3 gap-1.5 pt-2">
                          <button
                            type="button"
                            onClick={() => show(s.id)}
                            className="flex items-center justify-center gap-1 rounded-lg border border-line py-1.5 text-[10px] font-semibold"
                          >
                            <MapPin size={13} />
                            {tl("Map")}
                          </button>
                          {s.open_games > 0 ? <Link href={`/spots/${s.id}`} className="flex items-center justify-center rounded-lg bg-brand py-1.5 text-[10px] font-semibold text-white">{t("Join")}</Link> : <button
                            type="button"
                            onClick={() => setCreate(s.id)}
                            className="flex items-center justify-center gap-1 rounded-lg bg-brand py-1.5 text-[10px] font-semibold text-white"
                          >
                            <Plus size={13} />
                            {t("Game")}
                          </button>}
                          <a
                            href={navUrl(s.lat, s.lng)}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center justify-center gap-1 rounded-lg bg-gold py-1.5 text-[10px] font-semibold text-black"
                          >
                            <Navigation size={13} />
                            Go
                          </a>
                        </div>
                      </div>
                    </div>
                  </CarouselItem>
                ))}
              </CarouselContent>
            </Carousel>
          )}
        </div>
      </div>

      {/* Bookings sheet */}
      {bookings && (
        <div
          className="fixed inset-0 z-70 flex items-end justify-center bg-black/60 p-3"
          onClick={() => setBookings(false)}
        >
          <div
            className="max-h-[75dvh] w-full max-w-lg overflow-y-auto rounded-3xl bg-surface p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-semibold">{t("My bookings")}</h3>
              <button
                type="button"
                onClick={() => setBookings(false)}
                aria-label="Close"
                className="grid size-8 place-items-center rounded-full border border-line"
              >
                <X size={16} />
              </button>
            </div>
            <MyBookings refreshKey={0} />
          </div>
        </div>
      )}

      <CreateGameSheet
        open={create !== false}
        spotId={create || null}
        onClose={() => setCreate(false)}
      />
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<SpotsSkeleton />}>
      <Spots />
    </Suspense>
  );
}
