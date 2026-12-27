"use client";
import Media from "@/components/Media";
import T from "@/components/T";
import { useT } from "@/lib/useT";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { uploadImage } from "@/lib/upload";

interface Story { id: string; url: string; player_id: string }
// Instagram-like viewer: tap or swipe for the next and previous picture, across people. Auto-advances.
function Viewer({ groups, first, name, me, onDelete, onClose }: { groups: Story[][]; first: string; name: (id: string) => string; me?: string; onDelete: (id: string) => void; onClose: () => void }) {
  const tq = useT();
  const [pos, setPos] = useState(() => ({ g: Math.max(0, groups.findIndex((x) => x[0].player_id === first)), i: 0 }));
  const startX = useRef<number | null>(null);
  const group = groups[pos.g], story = group?.[pos.i];
  const next = () => { if (pos.i + 1 < group.length) setPos({ g: pos.g, i: pos.i + 1 }); else if (pos.g + 1 < groups.length) setPos({ g: pos.g + 1, i: 0 }); else onClose(); };
  const prev = () => { if (pos.i > 0) setPos({ g: pos.g, i: pos.i - 1 }); else if (pos.g > 0) setPos({ g: pos.g - 1, i: 0 }); };
  const jump = (d: number) => { const g = pos.g + d; if (g >= groups.length) onClose(); else if (g >= 0) setPos({ g, i: 0 }); };
  useEffect(() => { const timer = setTimeout(next, 5000); return () => clearTimeout(timer); });
  if (!story) return null;
  return createPortal(<div role="dialog" aria-modal="true" aria-label={name(story.player_id)} dir="ltr" className="fixed inset-0 z-[200] flex h-dvh flex-col overflow-hidden bg-black px-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-[calc(env(safe-area-inset-bottom)+0.75rem)] text-white">
    <div className="flex gap-1">{group.map((x, n) => <span key={x.id} className="h-1 flex-1 overflow-hidden rounded bg-white/30"><span className={`block h-full bg-white ${n < pos.i ? "w-full" : n === pos.i ? "animate-[story_5s_linear_forwards]" : "w-0"}`} /></span>)}</div>
    <div className="flex justify-between gap-3 py-3 text-sm"><b>{name(story.player_id)}</b><span className="flex gap-4">{story.player_id === me && <button onClick={() => onDelete(story.id)} aria-label={tq("Delete")}>🗑</button>}<button onClick={onClose} aria-label="Close">✕</button></span></div>
    <div className="relative min-h-0 flex-1 touch-none select-none" onPointerDown={(e) => { startX.current = e.clientX; }} onPointerUp={(e) => {
      if (startX.current === null) return;
      const dx = e.clientX - startX.current; startX.current = null;
      if (Math.abs(dx) > 50) jump(dx < 0 ? 1 : -1); else if (e.clientX < window.innerWidth / 3) prev(); else next();
    }}>
      <Media key={story.id} src={story.url} alt="" draggable={false} className="absolute inset-0 h-full w-full object-contain" />
    </div>
  </div>, document.body);
}

export default function Stories() {
  const tq = useT();
  const tl = useT();
  const tx = useT();
  const t = useT();
  const { user } = useAuth(), { s } = useStore();
  const [items, setItems] = useState<Story[]>([]), [view, setView] = useState<Story[]>([]), [msg, setMsg] = useState("");
  const load = useCallback(async () => setItems(((await supabase?.from("stories").select("id,url,player_id").order("created_at"))?.data ?? []) as Story[]), []);
  useEffect(() => { void load(); }, [load]);
  const name = (id: string) => s?.players.find((p) => p.id === id)?.name ?? "Player";
  const add = async (file?: File) => {
    if (!file) return;
    setMsg(tx("Uploading…"));
    try { await uploadImage("story", file); setMsg(""); await load(); } catch (e) { setMsg(e instanceof Error ? e.message : "Upload failed."); }
  };
  const remove = async (id: string) => { await supabase?.from("stories").delete().eq("id", id); setView([]); await load(); };
  return (<section aria-label={tq("Stories")} className="mx-auto mb-4 max-w-4xl rounded-3xl border border-line bg-bg p-3 shadow-lg">
    <div className="flex gap-3 overflow-x-auto pb-1">
      {user && <label className="w-16 shrink-0 cursor-pointer text-center text-xs"><span className="grid size-16 place-items-center rounded-full border-2 border-dashed border-line text-2xl">+</span>{tl("Add story")}<input type="file" accept="image/*" className="sr-only" onChange={(e) => { void add(e.target.files?.[0]); e.target.value = ""; }} /></label>}
      {[...new Set(items.map((i) => i.player_id))].map((id) => { const mine = items.filter((i) => i.player_id === id); return (
        <button key={id} onClick={() => setView(mine)} className="w-16 shrink-0 text-center text-xs"><Media decoding="async" src={mine[mine.length - 1].url} alt="" loading="lazy" className="size-16 rounded-full border-2 border-brand object-cover p-0.5" /><span className="block truncate">{name(id)}</span></button>); })}
    </div>
    <p role="status" className="text-xs"><T>{msg}</T></p>
    {view[0] && <Viewer groups={[...new Set(items.map((x) => x.player_id))].map((id) => items.filter((x) => x.player_id === id))} first={view[0].player_id} name={name} me={user?.id} onDelete={remove} onClose={() => setView([])} />}
  </section>);
}
