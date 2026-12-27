"use client";
import T from "@/components/T";
import { useT } from "@/lib/useT";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { motion, useMotionValue, useTransform } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { EXPLORE, type ExploreItem } from "@/config/explore";

const ITEMS = EXPLORE.filter((i) => i.hero);
const VISIBLE = 4;
const TAP_MOVE = 8;    // px a pointer may drift and still count as a tap
const TAP_TIME = 600;  // ms max tap duration

function StackCard({ item, depth, total, onFlick, onTap }: { item: ExploreItem; depth: number; total: number; onFlick: (d: 1 | -1) => void; onTap: () => void }) {
  const t = useT();
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-220, 220], [-14, 14]);
  const top = depth === 0;
  const Icon = item.Icon;

  const down = useRef<{ x: number; y: number; t: number } | null>(null);
  const moved = useRef(false);
  const flicked = useRef(false);
  const cancelled = useRef(false);

  const onPointerDown = (e: React.PointerEvent) => {
    if (!top || e.button !== 0 || !e.isPrimary) return;
    down.current = { x: e.clientX, y: e.clientY, t: Date.now() };
    moved.current = false;
    flicked.current = false;
    cancelled.current = false;
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!top || !down.current) return;
    const dx = e.clientX - down.current.x;
    const dy = e.clientY - down.current.y;
    if (Math.hypot(dx, dy) > TAP_MOVE) moved.current = true;
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (!top || !down.current) return;
    const dt = Date.now() - down.current.t;
    const dx = e.clientX - down.current.x;
    const dy = e.clientY - down.current.y;
    const dist = Math.hypot(dx, dy);
    const skip = moved.current || flicked.current || cancelled.current || dist > TAP_MOVE || dt > TAP_TIME;
    down.current = null;
    if (skip) return;
    onTap();
  };

  const onPointerCancel = () => {
    down.current = null;
    cancelled.current = true;
  };

  return (
    <motion.div
      role="button" tabIndex={top ? 0 : -1} aria-label={`${item.title}${item.soon ? ", coming soon" : ""}`}
      onKeyDown={(e) => { if (e.key === "Enter" && top) onTap(); }}
      drag={top ? "x" : false} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.7} dragSnapToOrigin
      onDragEnd={(_, i) => {
        if (i.offset.x < -70 || i.velocity.x < -450) { flicked.current = true; onFlick(1); }
        else if (i.offset.x > 70 || i.velocity.x > 450) { flicked.current = true; onFlick(-1); }
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      className="group absolute inset-0 flex cursor-pointer select-none items-center gap-3.5 overflow-hidden rounded-3xl bg-bg p-4 text-white [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)] transform-gpu dark:[border:1px_solid_rgba(255,255,255,.1)] dark:[box-shadow:0_-20px_80px_-20px_#ffffff1f_inset] shadow-2xl ring-1 ring-white/10"
      style={{ x, rotate: top ? rotate : 0, zIndex: total - depth, touchAction: "pan-y", pointerEvents: depth >= VISIBLE ? "none" : "auto" }}
      animate={{ scale: 1 - depth * 0.06, y: -depth * 11, rotateX: -depth * 3}}
      transition={{ type: "spring", stiffness: 320, damping: 30 }}
    >
      {/* soft depth gradient so the card reads as a surface, not a flat block */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(130%_130%_at_0%_0%,rgba(255,255,255,.16),transparent_55%),linear-gradient(120deg,transparent_45%,rgba(0,0,0,.22))]"
      />

      {/* icon tile with inner highlight + soft shadow */}
      <span className="relative grid size-12 shrink-0 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25 backdrop-blur-sm">
        <span aria-hidden className="absolute inset-0 rounded-2xl bg-linear-to-br from-white/30 via-transparent to-transparent" />
        <Icon size={24} className="relative text-white drop-shadow-[0_2px_6px_rgba(0,0,0,.35)]" />
      </span>

      {/* title + blurb */}
      <span className="relative min-w-0 flex-1">
        <span className="block truncate text-base font-bold leading-tight tracking-tight">
          {item.title}
        </span>
        <span className="mt-1 block truncate text-xs font-medium text-white/75">
          {item.blurb}
        </span>
      </span>

      {/* trailing action / status */}
      {item.soon ? (
        <span className="relative inline-flex shrink-0 items-center gap-1.5 rounded-full bg-black/35 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ring-1 ring-white/15 backdrop-blur">
          <span className="size-1.5 rounded-full bg-amber-400 shadow-[0_0_8px_2px_rgba(251,191,36,.6)]" />
          {t("Soon")}
        </span>
      ) : (
        <span className="relative grid size-9 shrink-0 place-items-center rounded-full bg-white/15 ring-1 ring-white/25 backdrop-blur-sm transition-all duration-200 group-hover:bg-white/25 group-hover:ring-white/45 group-active:scale-90">
          <ArrowUpRight size={18} className="text-white transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </span>
      )}
    </motion.div>
  );
}

// 3D card stack: drag the top card sideways to send it to the back. Tap the top card to open its page.
export default function HeroStack() {
  const tq = useT();
  const router = useRouter();
  const [active, setActive] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const n = ITEMS.length;
  const pick = (i: number) => {
    if ((i - active + n) % n !== 0) { setActive(i); return; }
    const it = ITEMS[i];
    if (it.soon) { setNote(`${it.title} is coming soon`); setTimeout(() => setNote(null), 1600); return; }
    router.push(it.href);
  };
  return (
    <div role="group" aria-label={tq("Quick links")} className="pt-8">
      <div className="relative h-24 perspective-[900px]">
        {ITEMS.map((it, i) => <StackCard key={it.id} item={it} depth={(i - active + n) % n} total={n} onFlick={(d) => setActive((a) => (a + d + n) % n)} onTap={() => pick(i)} />)}
      </div>
      <div className="mt-3 flex items-center justify-center gap-1.5" aria-hidden>
        {ITEMS.map((it, i) => <span key={it.id} className={`h-1.5 rounded-full transition-all ${i === active ? "w-5 bg-white" : "w-1.5 bg-white/30"}`} />)}
      </div>
      <p className="mt-1 h-4 text-center text-[11px]" role="status"><T>{note}</T></p>
    </div>
  );
}