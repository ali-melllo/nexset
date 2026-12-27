"use client";
import { useT } from "@/lib/useT";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { EXPLORE } from "@/config/explore";
import { cn } from "@/lib/utils";
import { AnimatedList } from "./ui/animated-list";
import { useChat } from "./Chat";

export default function ExploreCards() {
  const tz = useT();
  const chat = useChat();

  return (
    <AnimatedList
      delay={120}
      className="flex flex-col gap-0 perspective-[3000px] shadow-2xl mt-5 "
    >
      {EXPLORE.map((it, i) => {
        const Icon = it.Icon;
        const gradient = `linear-gradient(135deg, ${it.from}, ${it.to})`;
        const depth = EXPLORE.length - i +10;

        const cardContent = (
          <>
            {/* left half: image fading into the gradient */}
            <div className="relative w-1/2 shrink-0">
              <Image
                alt=""
                src={it.image}
                fill
                sizes="(min-width:640px) 25vw, 50vw"
                className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                style={{
                  maskImage: "linear-gradient(to right, black 55%, transparent 100%)",
                  WebkitMaskImage: "linear-gradient(to right, black 55%, transparent 100%)",
                }}
              />
            </div>

            {/* right half: text over the gradient */}
            <div className="relative flex min-w-0 flex-1 items-center! gap-2.5 px-3">
              <span className="grid size-8 shrink-0 place-items-center text-white">
                <Icon size={16} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-bold leading-tight tracking-tight text-white">
                  {it.title}
                </div>
                <div className="mt-0.5 truncate text-xs font-medium text-white/75">
                  {it.blurb}
                </div>
              </div>
              {it.soon ? (
                <span className="shrink-0 rounded-full bg-black/25 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white/90">
                  {tz("Soon")}
                </span>
              ) : (
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white/20 ring-1 ring-white/30 backdrop-blur-sm transition-transform duration-200 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
                  <ArrowUpRight size={14} className="text-white" />
                </span>
              )}
            </div>
          </>
        );

        const cardCls =
          "group relative flex item-center h-24 w-full overflow-hidden rounded-2xl text-white shadow-[0_8px_24px_-8px_rgba(0,0,0,0.35)] will-change-transform";

        return (
          <motion.div
            key={it.id}
            animate={{
              rotateX: i * 1.2,
              scale: 1 - i * 0.015,
            }}
            transition={{ type: "spring", stiffness: 240, damping: 28 }}
            style={{
              zIndex: depth,
              marginTop: i === 0 ? 0 : "-1.25rem",
              transformStyle: "preserve-3d",
            }}
          >
            {it.action === "chat" ? (
              <button
                onClick={chat.open}
                style={{ background: gradient }}
                className={cn(cardCls, "text-left")}
              >
                {cardContent}
              </button>
            ) : it.soon ? (
              <div
                style={{ background: gradient }}
                className={cn(cardCls, "opacity-60")}
              >
                {cardContent}
              </div>
            ) : (
              <Link
                href={it.href}
                style={{ background: gradient }}
                className={cardCls}
              >
                {cardContent}
              </Link>
            )}
          </motion.div>
        );
      })}
    </AnimatedList>
  );
}