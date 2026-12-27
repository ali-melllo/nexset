"use client";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";
import { useChat } from "@/components/Chat";
import InstallButton from "@/components/InstallButton";
import Media from "@/components/Media";
import { EXPLORE } from "@/config/explore";
import { useT } from "@/lib/useT";

// Responsive 3D grid: every destination is visible at once, the first one is featured.
export default function Explore() {
  const t = useT(), chat = useChat();
  return (
    <div className="mx-auto w-full max-w-6xl">
      <h1 className="text-2xl font-bold">{t("Explore")}</h1>
      <p className="mb-4 mt-1 text-sm text-mute">{t("Everything in one place.")}</p>
      <div className="grid auto-rows-[9.5rem] grid-cols-2 gap-3 [perspective:1000px] md:grid-cols-3 lg:auto-rows-[12rem] xl:grid-cols-4">
        {EXPLORE.map((it, i) => {
          const face = (<>
            <Media src={it.image} alt="" loading={i < 3 ? "eager" : "lazy"} className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-110" />
            <span className="absolute inset-0 bg-linear-to-t from-black/90 via-black/40 to-transparent" />
            <span className="absolute inset-0 rounded-3xl ring-1 ring-inset ring-white/20" />
            <span className="absolute start-3 top-3 grid size-9 place-items-center rounded-2xl text-white shadow-lg" style={{ background: `linear-gradient(135deg, ${it.from}, ${it.to})` }}><it.Icon size={18} /></span>
            {it.soon ? <span className="absolute end-3 top-3 rounded-full bg-black/60 px-2 py-0.5 text-[10px] text-white">{t("Soon")}</span> : <ArrowUpRight size={18} className="absolute end-3 top-3 text-white" />}
            <span className="absolute inset-x-0 bottom-0 p-3 text-start text-white">
              <b className="block truncate text-base lg:text-lg">{t(it.title)}</b>
              <span className="line-clamp-2 text-xs text-white/80">{t(it.blurb)}</span>
            </span>
          </>);
          const card = "group relative block size-full overflow-hidden rounded-3xl shadow-xl";
          return (
            <motion.div key={it.id} initial={{ opacity: 0, rotateX: 25, y: 30 }} animate={{ opacity: 1, rotateX: 0, y: 0 }} transition={{ delay: i * 0.05 }} className={i === 0 ? "col-span-2" : ""}>
              {it.action === "chat" ? <button type="button" data-tilt onClick={chat.open} className={card}>{face}</button>
                : it.soon ? <div className={card}>{face}</div>
                : <Link data-tilt href={it.href} className={card}>{face}</Link>}
            </motion.div>
          );
        })}
      </div>
      <div className="mt-5"><InstallButton /></div>
    </div>
  );
}
