"use client";
import Media from "@/components/Media";
import T from "@/components/T";
import { useT } from "@/lib/useT";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Check, Clock, MapPin, Users } from "lucide-react";
import { ChatButton } from "@/components/Chat";
import Skeleton from "@/components/Skeleton";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, type CarouselApi } from "@/components/ui/carousel";
import { BRAND } from "@/config/brand";
import { useQuery, withDb } from "@/lib/data";
import { FORMATS } from "@/lib/formats";
import { entryLabel, rpc, useLive, when, type GameCard, type SpotCard } from "@/lib/games";
import { cn } from "@/lib/utils";
import HeroStack from "@/components/HeroStack";
import { artUri } from "@/lib/art";
import { AnimatedShinyText } from "@/components/ui/animated-shinny-text";
import { TypingAnimation } from "@/components/ui/typing-animation";
import { NotificationList } from "@/components/ui/notification-list";

function useIsPWA() {
  const [pwa, setPwa] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(display-mode: standalone)");
    const check = () => setPwa(mq.matches || (window.navigator as any).standalone === true); // eslint-disable-line @typescript-eslint/no-explicit-any
    check();
    mq.addEventListener?.("change", check);
    return () => mq.removeEventListener?.("change", check);
  }, []);
  return pwa;
}

const photo = (g: GameCard) => g.image_url ?? artUri(g.spot_id);
const EASE = [0.22, 1, 0.36, 1] as const;

// One game: photo, details, Join and Details. Glass card so the big photo behind stays visible.
function GameSlide({ g, active, joining, joined, msg, onJoin }: { g: GameCard; active: boolean; joining: boolean; joined: boolean; msg: string | null; onJoin: () => void }) {
  const tl = useT();
  const t = useT();
  const full = g.players_count >= g.max_players, pct = Math.min(100, Math.round((g.players_count / g.max_players) * 100));
  return (
    <article className={cn("rounded-3xl bg-bg [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)] transform-gpu dark:[border:1px_solid_rgba(255,255,255,.1)] dark:[box-shadow:0_-20px_80px_-20px_#ffffff1f_inset] shadow-2xl transition-all duration-500 ease-out", active ? "scale-100 opacity-100" : "scale-[.93] opacity-60")}>
      <div className="flex gap-3 h-23 relative">
        <Link href={`/games/${g.id}`} tabIndex={active ? 0 : -1} className="absolute  flex w-full h-24 overflow-hidden rounded-t-2xl">
          <div className="absolute w-full bottom-0 h-22 rounded-t-2xl bg-linear-to-t from-bg to-transparent" />

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <Media decoding="async" src={photo(g)} alt="" className="size-full object-cover" loading="lazy" />
          <span className="absolute left-2 top-2 rounded-full bg-gold px-1.5 py-0.5 text-[9px] font-bold text-black">{FORMATS[g.format].label}</span>
          {g.status === "live" && <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded-full bg-red-600 px-1.5 py-0.5 text-[9px] font-bold text-white"><span className="size-1 animate-pulse rounded-full bg-white" />{t("LIVE")}</span>}
        </Link>

      </div>
      <div className="px-3 pt-4 flex items-center gap-2">
        <Users size={13} className="shrink-0 text-mute" />
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line"><motion.div className="h-full rounded-full bg-brand" initial={false} animate={{ width: `${pct}%` }} transition={{ duration: 0.6, ease: EASE }} /></div>
        <span className="text-[11px] font-medium tabular-nums">{g.players_count}/{g.max_players}</span>
      </div>

      <div className="min-w-0 grid grid-cols-2 px-3 pt-1 pb-0">
        <Link href={`/games/${g.id}`} tabIndex={active ? 0 : -1} className="block truncate text-sm font-semibold leading-tight">{g.title || g.spot_name}</Link>
        <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-mute line-clamp-1 max-w-10/12"><MapPin size={11} className="shrink-0" />{g.spot_name} · {g.spot_area}</p>
        <p className="mt-1 flex items-center gap-1 text-[11px]"><Clock size={11} className="shrink-0 text-mute" />{when(g.starts_at)}</p>
        <p className="mt-1 truncate text-[10px] font-medium text-mute">{g.environment === "indoor" ? t("Indoor") : t("Outdoor")} · {entryLabel(g.price_toman)}</p>
      </div>

      <div className="px-3 pt-2 pb-3 grid grid-cols-[1fr_auto] gap-2">
        {joined ? (
          <Link href={`/games/${g.id}`} tabIndex={active ? 0 : -1} className="flex h-10 items-center justify-center gap-1.5 rounded-full bg-ok/20 text-sm font-semibold text-ok"><Check size={15} />{t("You're in")}</Link>
        ) : (
          <button onClick={onJoin} disabled={joining || full} tabIndex={active ? 0 : -1} className="h-10 rounded-full bg-gold text-sm font-semibold text-black transition active:scale-95 disabled:opacity-60">{joining ? t("Joining…") : full ? "Game is full" : t("Join game")}</button>
        )}
        <Link href={`/games/${g.id}`} tabIndex={active ? 0 : -1} aria-label={`Open ${g.title || g.spot_name}`} className="flex h-10 items-center gap-1 rounded-full border border-line bg-bg/40 px-4 text-sm font-medium transition active:scale-95">{tl("Details")}<ArrowUpRight size={14} /></Link>
      </div>
      {msg && <p role="alert" className="mt-2 rounded-xl bg-red-500/15 px-2.5 py-1.5 text-[11px] text-red-500"><T>{msg}</T></p>}
    </article>
  );
}

function GamesCarousel({ spots, games, loading, error, onChanged, onActive }: { spots: SpotCard[]; games: GameCard[]; loading: boolean; error: string | null; onChanged: () => void; onActive: (i: number) => void }) {
  const tq = useT();
  const t = useT();
  const [api, setApi] = useState<CarouselApi>();
  const [active, setActive] = useState(0), [count, setCount] = useState(0);
  const [joining, setJoining] = useState<string | null>(null), [mine, setMine] = useState<Set<string>>(new Set()), [msg, setMsg] = useState<{ id: string; text: string } | null>(null);

  useEffect(() => {
    if (!api) return;
    const on = () => { const i = api.selectedScrollSnap(); setActive(i); onActive(i); setCount(api.scrollSnapList().length); };
    on(); api.on("select", on); api.on("reInit", on);
    return () => { api.off("select", on); api.off("reInit", on); };
  }, [api, onActive]);

  const join = useCallback(async (id: string) => {
    setJoining(id); setMsg(null);
    const r = await rpc("join_game", { p_game: id });
    setJoining(null);
    if (r.error) { setMsg({ id, text: r.error }); setTimeout(() => setMsg(null), 4000); return; }
    setMine((s) => new Set(s).add(id)); onChanged();
  }, [onChanged]);

  if (loading) return <div role="status" aria-label={tq("Loading games")} className="px-4 md:px-10"><Skeleton className="h-42 w-full max-w-md rounded-3xl" /></div>;
  if (error) return <p role="alert" className="mx-5 max-w-md rounded-2xl bg-gold/25 p-3 text-xs md:mx-10"><T>{error}</T></p>;
  if (games.length === 0 && spots.length === 0) return (
    <div className="mx-4 max-w-md rounded-3xl flex flex-col justify-center items-center bg-bg [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)] transform-gpu dark:[border:1px_solid_rgba(255,255,255,.1)] dark:[box-shadow:0_-20px_80px_-20px_#ffffff1f_inset] shadow-2xl p-4 text-center h-40 backdrop-blur-xl md:mx-10">
      <p className="font-semibold">{t("No games yet")}</p><p className="mt-0.5 text-xs text-mute">{t("Be the first to create one and invite the crew.")}</p>
      <Link href="/games" className="mt-3 inline-flex h-10 items-center rounded-full bg-gold px-6 text-sm font-semibold text-black active:scale-95">{t("Create a game")}</Link>
    </div>
  );
  return (
    <div data-noreveal className="w-full">
      <Carousel setApi={setApi} opts={{ align: "center", containScroll: false, dragFree: false, skipSnaps: false }} className="w-full px-1 md:px-14" aria-label={tq("Upcoming games")}>
        <CarouselContent className="-ml-3 py-1">
          {games.map((g, i) => (
            <CarouselItem key={g.id} className="basis-[88%] pl-3 sm:basis-[52%] lg:basis-[34%]" aria-label={`${i + 1} of ${games.length + spots.length}`}
              onClickCapture={(e) => { if (i !== active) { e.preventDefault(); e.stopPropagation(); api?.scrollTo(i); } }}>
              <GameSlide g={g} active={i === active} joining={joining === g.id} joined={g.joined || mine.has(g.id)} msg={msg?.id === g.id ? msg.text : null} onJoin={() => void join(g.id)} />
            </CarouselItem>
          ))}
          {spots.map((p, i) => (
            <CarouselItem key={p.id} className="basis-[88%] pl-3 sm:basis-[52%] lg:basis-[34%]" aria-label={`${games.length + i + 1} of ${games.length + spots.length}`}>
              <Link href={`/spots/${p.id}`} className="flex h-full min-h-36 gap-3 rounded-3xl border border-line bg-bg/80 p-3 backdrop-blur-md">
                <Media decoding="async" src={p.image_url || "/images/heroo.jpg"} alt="" loading="lazy" className="aspect-square w-24 self-center rounded-2xl object-cover" />
                <span className="flex min-w-0 flex-col justify-center gap-1 text-start"><b className="truncate">{p.name}</b><span className="truncate text-xs text-mute">{p.area}</span><span className="text-xs">{entryLabel(p.price_toman)}</span><span className="text-sm font-semibold text-brand">{t("View spot")}</span></span>
              </Link>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious className="hidden md:grid md:left-1" /><CarouselNext className="hidden md:grid md:right-1" />
      </Carousel>
      {count > 1 && (
        <div className="mt-2 flex justify-center gap-1.5" role="tablist" aria-label={tq("Choose a game")}>
          {Array.from({ length: count }, (_, i) => <button key={i} role="tab" aria-selected={i === active} aria-label={`Game ${i + 1}`} onClick={() => api?.scrollTo(i)} className={cn("h-1.5 rounded-full transition-all duration-300", i === active ? "w-5 bg-ink" : "w-1.5 bg-ink/30")} />)}
        </div>
      )}
    </div>
  );
}

export default function Page() {
  const t = useT();
  const pwa = useIsPWA(), reduce = useReducedMotion();
  const q = useQuery<GameCard[]>(() => withDb((sb) => sb.from("game_cards").select("*").eq("is_active", true).order("starts_at").limit(8)), "hero-games");
  useLive([{ table: "spot_games" }, { table: "game_players" }], () => void q.reload(), "hero-games");
  const games = useMemo(() => q.data ?? [], [q.data]);
  const sq = useQuery<SpotCard[]>(() => withDb((sb) => sb.from("spot_cards").select("*").order("rating", { ascending: false }).limit(12)), "hero-spots");
  // Spots that already have a game appear through that game's card.
  const spots = useMemo(() => (sq.data ?? []).filter((p) => !games.some((g) => g.spot_id === p.id)).slice(0, 5), [sq.data, games]);

  // The photo behind everything follows the game in the middle of the carousel.
  const [bgIndex, setBgIndex] = useState(0);
  const bg = games[bgIndex];

  return (
    <section
      aria-labelledby="hero-title"
      // One screen, no scrolling: the viewport minus the header and bottom bar (adjust the two numbers if those change).
      className={cn(pwa ? "mt-0 h-[calc(100dvh-15rem-env(safe-area-inset-top))]" : "h-[calc(100dvh-10rem-env(safe-area-inset-top))]", "relative isolate flex flex-col justify-between overflow-x-hidden bg-bg text-ink md:h-[calc(100dvh-9rem)]")}
    >

      {/* Photo of the active game (or the default night court). Crossfades with a slow zoom. */}
      <div aria-hidden className="absolute inset-0 -z-10">
        <AnimatePresence initial={false}>
          <motion.div key={bg?.id ?? "default"} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.9, ease: EASE }}>
            <Image src="/images/heroo.jpg" alt="" fill priority sizes="(min-width: 768px) 80vw, 100vw" className="object-cover object-[50%_90%]" />
          </motion.div>
        </AnimatePresence>
        <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, var(--bg) 0%, color-mix(in oklab, var(--bg) 78%, transparent) 26%, transparent 46%, transparent 52%, color-mix(in oklab, var(--bg) 72%, transparent) 74%, var(--bg) 100%)" }} />
        <div className="absolute inset-0 shadow-[inset_0_0_3.5rem_2rem_var(--bg)]" />
      </div>

      {/* Keep the assistant button readable on both themes. */}
      <div className="contents">
        <ChatButton />
      </div>

      <div className="flex min-w-0 text-center flex-col gap-1 px-5 pt- md:px-10 md:pt-10">
        <AnimatedShinyText id="hero-title" className="max-w-xl text-balance text-2xl font-extrabold leading-tight md:text-6xl">{BRAND.tagline}</AnimatedShinyText>
        <TypingAnimation className="px-10 min-h-10 text-pretty text-xs text-mute md:text-sm">{t("Pick your days, claim your spot on the court and keep the night games going")}</TypingAnimation>
      </div>

      <div className="md:pb-8">
        <GamesCarousel spots={spots} games={games} loading={q.loading || sq.loading} error={q.error} onChanged={() => void q.reload()} onActive={setBgIndex} />
      </div>

      <div className="px-5 pt-3 w-full">
        <HeroStack />
      </div>
    </section>
  );
}
