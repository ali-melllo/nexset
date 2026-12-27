"use client";
import T from "@/components/T";
import Media from "@/components/Media";
import { useT } from "@/lib/useT";
import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { ImagePlus, Trash2 } from "lucide-react";
import Sheet from "@/components/Sheet";
import { AnimatedList } from "@/components/ui/animated-list";
import Skeleton from "@/components/Skeleton";
import { HeadingSkeleton } from "@/components/Skeletons";
import { photoSrc } from "@/lib/art";
import { uploadImage } from "@/lib/upload";
import { useQuery, withDb } from "@/lib/data";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { CARD, fmtDate } from "@/lib/ui";
import { cn } from "@/lib/utils";

interface Img { id: string; url: string; caption: string; game: string; player_id: string | null; created_at: string }
const tilt = (id: string) => ((id.charCodeAt(0) + id.charCodeAt(id.length - 1)) % 7) - 3;

export default function Gallery() {
  const tl = useT();
  const t = useT();
  const { s, me } = useStore();
  const q = useQuery<Img[]>(() => withDb((sb) => sb.from("gallery_images").select("*").order("created_at", { ascending: false })), "gallery");
  const [active, setActive] = useState(0);
  const [view, setView] = useState<Img | null>(null);
  const [draft, setDraft] = useState<{ url: string; file: File; caption: string; game: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const imgs = q.data ?? [];

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
    try { setErr(null); setDraft({ url: URL.createObjectURL(f), file: f, caption: "", game: "" }); } catch (x) { setErr(x instanceof Error ? x.message : "Could not read that image."); }
  };
  const save = async () => {
    if (!draft) return; setBusy(true); setErr(null);
    try { await uploadImage("gallery", draft.file, { caption: draft.caption, game: draft.game }); setDraft(null); setActive(0); await q.reload(); }
    catch (x) { setErr(x instanceof Error ? x.message : "Upload failed."); }
    setBusy(false);
  };
  const remove = async (i: Img) => { if (!supabase) return; await supabase.from("gallery_images").delete().eq("id", i.id); setView(null); setActive(0); await q.reload(); };

  if (q.loading || !s) return <div className="mx-auto max-w-4xl xl:max-w-6xl"><HeadingSkeleton /><Skeleton className="mt-4 h-[26rem] rounded-3xl" /></div>;
  return (
    <div className="mx-auto max-w-4xl pb-6">
      <div className="flex items-end justify-between gap-3"><div><h1 className="text-2xl font-bold">{t("Gallery")}</h1><p className="text-sm text-mute">{t("Our games, one photo at a time. Swipe the album.")}</p></div>
        <button onClick={() => file.current?.click()} className="flex shrink-0 items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-xs font-semibold text-white"><ImagePlus size={14} />{t("Add photo")}</button>
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => void pick(e)} /></div>
      {(q.error || err) && <p role="alert" className="mt-3 rounded-xl bg-gold/25 p-3 text-sm">{q.error ?? err}</p>}
      {imgs.length === 0 ? <p className="mt-6 text-sm text-mute">{t("No photos yet. Add the first one!")}</p> : (
        <>
          <motion.div className="relative mx-auto mt-4 h-[min(27rem,52dvh)] max-w-md select-none [perspective:1100px]" style={{ touchAction: "pan-y" }}
            onPanEnd={(_, i) => { if (i.offset.x < -40) setActive((a) => Math.min(imgs.length - 1, a + 1)); else if (i.offset.x > 40) setActive((a) => Math.max(0, a - 1)); }}>
            {imgs.map((im, i) => {
              const o = i - active, abs = Math.abs(o);
              if (abs > 3) return null;
              return (
                <motion.button key={im.id} onClick={() => (o === 0 ? setView(im) : setActive(i))} aria-label={im.caption || "Photo"}
                  className="absolute left-1/2 top-2 -ml-34 w-68 bg-white p-3 pb-14 text-left shadow-2xl" style={{ zIndex: 50 - abs }}
                  animate={{ x: o * 52, rotateY: Math.max(-55, Math.min(55, -o * 34)), rotateZ: tilt(im.id), z: -abs * 80, scale: 1 - abs * 0.05, opacity: 1 - abs * 0.18 }}
                  transition={{ type: "spring", stiffness: 240, damping: 26 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <Media loading="lazy" decoding="async" src={photoSrc(im.url)} alt="" draggable={false} className="aspect-square w-full bg-neutral-200 object-cover" />
                  <span className="absolute inset-x-3 bottom-3 block truncate text-center text-sm font-medium italic text-neutral-700">{im.caption || im.game || "Volleyball night"}</span>
                </motion.button>
              );
            })}
          </motion.div>
          <p className="text-center text-xs text-mute">{active + 1} / {imgs.length} · tap the front photo to open it</p>
          <h2 className="mb-3 mt-6 font-semibold">{t("All photos")}</h2>
          <AnimatedList delay={100} className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {imgs.map((im, i) => (
              <button key={im.id} onClick={() => { setActive(i); window.scrollTo({ top: 0, behavior: "smooth" }); }} className={cn(CARD, "block w-full overflow-hidden text-left")}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <Media loading="lazy" decoding="async" src={photoSrc(im.url)} alt="" className="aspect-square w-full object-cover" />
                <span className="block truncate p-2 text-xs text-mute">{im.caption || im.game}</span>
              </button>
            ))}
          </AnimatedList>
        </>
      )}
      <Sheet open={view !== null} onClose={() => setView(null)} title={view?.caption || "Photo"}>
        {view && <div className="space-y-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <Media loading="lazy" decoding="async" src={photoSrc(view.url)} alt={view.caption} className="w-full rounded-2xl" />
          <p className="text-xs text-mute">{[view.game, fmtDate(view.created_at), s.players.find((p) => p.id === view.player_id)?.name].filter(Boolean).join(" · ")}</p>
          {view.player_id === me && <button onClick={() => void remove(view)} className="flex w-full items-center justify-center gap-2 rounded-xl border border-line py-2.5 text-sm text-red-500"><Trash2 size={15} />{t("Delete my photo")}</button>}
        </div>}
      </Sheet>
      <Sheet open={draft !== null} onClose={() => setDraft(null)} title={tl("Add a photo")}>
        {draft && <div className="space-y-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <Media loading="lazy" decoding="async" src={draft.url} alt="Preview" className="max-h-64 w-full rounded-2xl object-cover" />
          {([["Caption", "caption"], ["Game or event", "game"]] as const).map(([l, k]) => <label key={k} className="block text-xs text-mute"><T>{l}</T><input value={draft[k]} maxLength={80} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} className="mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2.5 text-sm text-ink outline-none focus:border-brand" /></label>)}
          <button onClick={() => void save()} disabled={busy} className="w-full rounded-2xl bg-brand py-3.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Uploading…" : "Add to gallery"}</button>
        </div>}
      </Sheet>
    </div>
  );
}
