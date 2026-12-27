"use client";
import { useT } from "@/lib/useT";
import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import CreateGameSheet from "@/components/CreateGameSheet";
import GameCard from "@/components/GameCard";
import { Chips, MoreButton, SearchBar } from "@/components/SearchBar";
import { HeadingSkeleton, GridSkeleton } from "@/components/Skeletons";
import { usePaged } from "@/lib/data";
import { useLive, type GameCard as G } from "@/lib/games";

const dayEnd = (add: number) => { const d = new Date(); d.setDate(d.getDate() + add); d.setHours(23, 59, 59, 999); return d.toISOString(); };

export default function Games() {
  const tq = useT();
  const t = useT();
  const [search, setSearch] = useState(""), [scope, setScope] = useState("upcoming"), [env, setEnv] = useState(""), [entry, setEntry] = useState(""), [fmt, setFmt] = useState(""), [span, setSpan] = useState("");
  const [create, setCreate] = useState(false);
  const eq = useMemo(() => ({ environment: env, entry, format: fmt, is_active: scope === "past" ? "false" : "true", joined: scope === "mine" ? "true" : "" }), [env, entry, fmt, scope]);
  const where = useMemo<["starts_at", "lte", string][]>(() => (span === "today" ? [["starts_at", "lte", dayEnd(0)]] : span === "week" ? [["starts_at", "lte", dayEnd(7)]] : []), [span]);
  const lst = usePaged<G>({ table: "game_cards", cols: ["spot_name", "spot_area", "title", "host_name"], search, eq, where, order: "starts_at", asc: scope !== "past", size: 8 });
  useLive([{ table: "spot_games" }, { table: "game_players" }], () => void lst.reload(), "games-list");
  const rows = lst.data ?? [];

  return (
    <div className="mx-auto max-w-4xl xl:max-w-6xl pb-4">
      <div className="flex items-center justify-between gap-3">
        <div><h1 className="text-2xl font-bold">{t("Games")}</h1><p className="text-xs text-mute">{t("Join a game at any spot, or create your own.")}</p></div>
        <button onClick={() => setCreate(true)} className="flex shrink-0 items-center gap-1.5 rounded-full bg-brand px-4 py-2.5 text-xs font-semibold text-white active:scale-95"><Plus size={14} />{t("Create")}</button>
      </div>
      <div className="mt-4 space-y-2">
        <SearchBar value={search} onChange={setSearch} placeholder={t("Search games, spots, areas, hosts…")} />
          <Chips label={tq("Show")} value={scope} onChange={setScope} options={[["upcoming", t("Upcoming")], ["mine", t("My games")], ["past", t("Past")]]} />
          <Chips label={tq("Place")} value={env} onChange={setEnv} options={[["", t("Any place")], ["indoor", t("Indoor")], ["outdoor", t("Outdoor")]]} />
          <Chips label={tq("Entry")} value={entry} onChange={setEntry} options={[["", t("Any entry")], ["free", t("Free")], ["paid", t("Paid entry")]]} />
          <Chips label={tq("Game type")} value={fmt} onChange={setFmt} options={[["", t("Any type")], ["3v3", "3 vs 3"], ["4v4", "4 vs 4"], ["6v6", "6 vs 6"]]} />
          {scope === "upcoming" && <Chips label={tq("When")} value={span} onChange={setSpan} options={[["", t("Any time")], ["today", t("Today")], ["week", t("Next 7 days")]]} />}
      </div>
      {lst.error && <p role="alert" className="mt-3 rounded-xl bg-gold/25 p-3 text-sm">{lst.error.includes("game_cards") ? "Database not updated yet. Run supabase/schema_v5_games.sql in the Supabase SQL Editor." : lst.error}</p>}
      <h2 className="mb-3 mt-5 font-semibold">{lst.count ?? rows.length} game{(lst.count ?? rows.length) === 1 ? "" : "s"}</h2>
      {lst.loading ? <GridSkeleton count={4} /> : rows.length === 0 && !lst.error ? (
        <div className="rounded-2xl border border-line bg-surface p-6 text-center"><p className="font-semibold">{t("No games found")}</p><p className="mt-1 text-sm text-mute">{scope === "mine" ? "You have not joined a game yet." : "Try other filters, or be the first to create one."}</p><button onClick={() => setCreate(true)} className="mt-4 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white">{t("Create a game")}</button></div>
      ) : <div className="grid items-stretch gap-3 sm:grid-cols-2 xl:grid-cols-3">{rows.map((g) => <GameCard key={g.id} g={g} onChanged={() => void lst.reload()} />)}</div>}
      <MoreButton show={lst.hasMore} onClick={lst.more} />
      <CreateGameSheet open={create} onClose={() => setCreate(false)} />
    </div>
  );
}
