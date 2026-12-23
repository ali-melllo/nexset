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
import Image from "next/image";
import ExploreCards from "@/components/ExploreCards";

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
              className="absolute left-1/2 top-4 -ml-22 flex gap-2 bg-bg [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)] transform-gpu dark:[border:1px_solid_rgba(255,255,255,.1)] dark:[box-shadow:0_-20px_80px_-20px_#ffffff1f_inset] h-60 w-44 flex-col justify-between rounded-2xl text-left text-white shadow-2xl "
              style={{ zIndex: 50 - abs, pointerEvents: abs > 3 ? "none" : "auto" }}
              animate={{ x: o * 54, rotateY: Math.max(-62, Math.min(62, -o * 38)), z: -abs * 70, scale: 1 - abs * 0.04 }}
              transition={{ type: "spring", stiffness: 260, damping: 28 }}>
              <div className="size-full relative flex">
                <Image
                  alt={"volleyball"}
                  src={it.image}
                  height={500}
                  width={500}
                  className="size-full h-40 object-cover rounded-t-2xl absolute top-0"
                />

                <div className="absolute h-40 inset-0 bg-linear-to-t rounded-t-2xl from-bg via-bg/70 to-transparent" />

              </div>

              <div className="flex flex-col justify-center h-3/6">
                <span className=" mx-3 mb-3"><span className="block text-lg font-bold leading-tight">{it.title}</span><span className="mt-1 block text-xs text-white/80">{it.blurb}</span></span>
              </div>

              {it.soon && <span className="absolute mx-3 right-3 top-3 rounded-full bg-black/30 px-2 py-0.5 text-[10px] font-semibold uppercase">Soon</span>}
            </motion.button>
          );
        })}
      </motion.div>

     <ExploreCards/>
      <InstallButton className="mt-6 w-full" />
    </div>
  );
}
