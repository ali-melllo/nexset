"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { AnimatedList } from "@/components/ui/animated-list";
import InstallButton from "@/components/InstallButton";
import { useChat } from "@/components/Chat";
import { EXPLORE } from "@/config/explore";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/utils";

export default function Explore() {
  const router = useRouter();
  const chat = useChat();
  const [active, setActive] = useState(0);
  const n = EXPLORE.length;
  const cur = EXPLORE[active];
  const open = (i: number) => { const it = EXPLORE[i]; if (it.action === "chat") chat.open(); else if (!it.soon) router.push(it.href); };
  return (
    <div className="mx-auto w-full  overflow-x-hidden">
      <h1 className="text-2xl font-bold">Explore</h1>
      <p className="my-2 text-xs text-mute">Everything the crew has to offer. Swipe the cards, tap the front one to open it.</p>
      <motion.div className="relative mx-auto h-72 max-w-md select-none perspective-[1100px]" style={{ touchAction: "pan-y" }}
        onPanEnd={(_, i) => { if (i.offset.x < -40) setActive((a) => Math.min(n - 1, a + 1)); else if (i.offset.x > 40) setActive((a) => Math.max(0, a - 1)); }}>
        {EXPLORE.map((it, i) => {
          const o = i - active, abs = Math.abs(o), Icon = it.Icon;
          return (
            <motion.button key={it.id} onClick={() => (o === 0 ? open(i) : setActive(i))} aria-label={`${it.title}${it.soon ? ", coming soon" : ""}`}
              className="absolute left-1/2 top-4 -ml-22 flex h-60 w-44 flex-col justify-between rounded-3xl p-4 text-left text-white shadow-2xl ring-1 ring-white/10"
              style={{ background: `linear-gradient(160deg, ${it.from}, ${it.to})`, zIndex: 50 - abs, pointerEvents: abs > 3 ? "none" : "auto" }}
              animate={{ x: o * 54, rotateY: Math.max(-62, Math.min(62, -o * 38)), z: -abs * 70, scale: 1 - abs * 0.04, opacity: abs > 3 ? 0 : 1 - abs * 0.12 }}
              transition={{ type: "spring", stiffness: 260, damping: 28 }}>
              <span className="grid size-12 place-items-center rounded-2xl bg-white/20"><Icon size={26} /></span>
              <span><span className="block text-lg font-bold leading-tight">{it.title}</span><span className="mt-1 block text-xs text-white/80">{it.blurb}</span></span>
              {it.soon && <span className="absolute right-3 top-3 rounded-full bg-black/30 px-2 py-0.5 text-[10px] font-semibold uppercase">Soon</span>}
            </motion.button>
          );
        })}
      </motion.div>
      {/* <div className="mt-2 flex items-center justify-center gap-3">
        <span className="text-sm font-semibold">{cur.title}</span>
        <button onClick={() => open(active)} disabled={cur.soon} className="flex items-center gap-1 rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-40">{cur.soon ? "Coming soon" : "Open"}<ArrowUpRight size={14} /></button>
      </div> */}
      {/* <h2 className="mb-3 mt-8 font-semibold">All sections</h2> */}
      <AnimatedList delay={120} className="grid gap-2 grid-cols-1 sm:grid-cols-2 ">
        {EXPLORE.map((it) => {
          const Icon = it.Icon;
          const body = (<>
          <span className="grid size-10 shrink-0 e place-items-center rounded-xl text-white" style={{ background: `linear-gradient(135deg, ${it.from}, ${it.to})` }}><Icon size={18} /></span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{it.title}</span><span className="block truncate text-xs text-mute">{it.blurb}</span></span>
            {it.soon ? <span className="rounded-full border border-line px-2 py-0.5 text-[10px] text-mute">Soon</span> : <ArrowUpRight size={16} className="text-mute" />}
            </>);
          if (it.action === "chat") return <button key={it.id} onClick={chat.open} className={cn(CARD, "flex w-full items-center gap-3 py-5! p-3 text-left")}>{body}</button>;
          return it.soon ? <div key={it.id} className={cn(CARD, "flex items-center gap-3 py-5! p-3 opacity-60")}>{body}</div> : <Link key={it.id} href={it.href} className={cn(CARD, "flex items-center gap-3 py-5! p-3")}>{body}</Link>;
        })}
      </AnimatedList>
      <InstallButton className="mt-6 w-full" />
    </div>
  );
}
