"use client";
import T from "@/components/T";
import { useT } from "@/lib/useT";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { authedFetch } from "@/lib/api";
import { rpc } from "@/lib/games";
import { useStore } from "@/lib/store";

export default function Invite({ game, taken }: { game: string; taken: string[] }) {
  const tq = useT();
  const tx = useT();
  const { s } = useStore(), [q, setQ] = useState(""), [msg, setMsg] = useState("");
  const list = q ? (s?.players ?? []).filter((p) => !taken.includes(p.id) && p.name.toLowerCase().includes(q.toLowerCase())).slice(0, 5) : [];
  const send = async (player: string) => {
    const { error } = await rpc("invite_player", { p_game: game, p_player: player });
    setMsg(error ?? tx("Invite sent"));
    if (!error) void authedFetch("/api/push/notify", { method: "POST", body: JSON.stringify({ kind: "invite", game, player }) }).catch(() => undefined);
  };
  return (<section className="my-3 space-y-2">
    <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx("Invite a player by name")} aria-label={tx("Invite a player")} />
    {list.map((p) => <Button variant="outline" key={p.id} onClick={() => void send(p.id)} className="w-full justify-between"><span>{p.name}</span><b>{tx("Invite")}</b></Button>)}
    {q && !s && <div aria-label={tq("Searching")} className="h-11 animate-pulse rounded-xl bg-brand/10" />}
    <p role="status" className="text-xs"><T>{msg}</T></p>
  </section>);
}
