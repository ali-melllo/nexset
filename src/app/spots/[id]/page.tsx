"use client";
import { useT } from "@/lib/useT";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, CalendarCheck, Plus } from "lucide-react";
import { BookSheet } from "@/components/Booking";
import CreateGameSheet from "@/components/CreateGameSheet";
import GameCard from "@/components/GameCard";
import SpotInfo from "@/components/SpotInfo";
import { HeadingSkeleton, ListSkeleton } from "@/components/Skeletons";
import { useQuery, withDb } from "@/lib/data";
import { useLive, type GameCard as G, type SpotCard } from "@/lib/games";

export default function SpotPage() {
  const tl = useT();
  const { id } = useParams<{ id: string }>();
  const spot = useQuery<SpotCard | null>(() => withDb((sb) => sb.from("spot_cards").select("*").eq("id", id).maybeSingle()), `spot-${id}`);
  const games = useQuery<G[]>(() => withDb((sb) => sb.from("game_cards").select("*").eq("spot_id", id).eq("is_active", true).order("starts_at")), `spot-games-${id}`);
  useLive([{ table: "spot_games" }, { table: "game_players" }], () => { void games.reload(); void spot.reload(); }, `spot-${id}`);
  const [create, setCreate] = useState(false), [book, setBook] = useState(false);
  if (spot.loading) return <div className="mx-auto max-w-3xl"><HeadingSkeleton /><div className="mt-4"><ListSkeleton count={2} className="h-48" /></div></div>;
  const s = spot.data;
  if (!s) return <div className="mx-auto max-w-3xl"><p className="rounded-xl bg-gold/25 p-3 text-sm">{spot.error ?? "Spot not found."}</p><Link href="/spots" className="mt-3 inline-block text-sm text-brand">{tl("Back to spots")}</Link></div>;
  const rows = games.data ?? [];
  return (
    <div className="mx-auto max-w-3xl pb-6">
      <Link href="/spots" className="mb-2 inline-flex items-center gap-1 text-sm text-mute"><ArrowLeft size={14} />{tl("All spots")}</Link>
      <SpotInfo spot={s} />
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button onClick={() => setCreate(true)} className="flex items-center justify-center gap-1.5 rounded-2xl bg-brand py-3 text-sm font-semibold text-white"><Plus size={16} />{tl("Create a game here")}</button>
        <button onClick={() => setBook(true)} className="flex items-center justify-center gap-1.5 rounded-2xl border border-line py-3 text-sm font-semibold"><CalendarCheck size={16} />{tl("Book the court")}</button>
      </div>
      <h2 className="mb-3 mt-6 text-lg font-bold">{tl("Games here (")}{rows.length})</h2>
      {rows.length === 0 ? <p className="rounded-2xl border border-line bg-surface p-5 text-center text-sm text-mute">{tl("No upcoming games at this spot yet. Create the first one.")}</p> : <div className="grid items-stretch gap-3 sm:grid-cols-2">{rows.map((g) => <GameCard key={g.id} g={g} onChanged={() => { void games.reload(); void spot.reload(); }} />)}</div>}
      <CreateGameSheet open={create} spotId={id} onClose={() => setCreate(false)} />
      <BookSheet spot={book ? { id: s.id, name: s.name, price_toman: s.price_toman } : null} onClose={() => setBook(false)} onDone={() => undefined} />
    </div>
  );
}
