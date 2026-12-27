"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useT } from "@/lib/useT";
import { NAV, isActive } from "@/config/nav";

function useIsPWA() {
  const [pwa, setPwa] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(display-mode: standalone)");
    const check = () =>
      setPwa(mq.matches || (window.navigator as Navigator & { standalone?: boolean }).standalone === true);
    check();
    mq.addEventListener?.("change", check);
    return () => mq.removeEventListener?.("change", check);
  }, []);
  return pwa;
}

export default function BottomNav() {
  const tq = useT();
  const path = usePathname();
  const pwa = useIsPWA(), t = useT();
  if (path === "/login" || path === "/restricted") return null;

  return (
    <nav
      aria-label={tq("Main")}
      className={`fixed inset-x-0 bottom-0 z-40  bg-bg [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)] transform-gpu dark:[border:1px_solid_rgba(255,255,255,.1)] dark:[box-shadow:0_-20px_80px_-20px_#ffffff1f_inset] shadow-2xl md:hidden ${
        pwa
          ? "pt-3 pb-[max(env(safe-area-inset-bottom),0.75rem)]"
          : "py-2"
      }`}
    >
      <div className="grid items-center" style={{ gridTemplateColumns: `repeat(${NAV.length}, minmax(0, 1fr))` }}>
        {NAV.map((n , i) => {
          const { href, label, Icon } = n;
          const on = isActive(path, n);
          return (
            <Link
              key={href}
              href={href}
              aria-current={on ? "page" : undefined}
              className={`relative ${i === 2  ? "scale -mt-1" : ""} flex flex-col items-center gap-0.5 text-[10px] font-medium ${
                pwa ? "py-1.5" : "py-1"
              }`}
            >
              {on && (
                <motion.span
                  layoutId="nav-pill"
                  className="absolute inset-x-1 -top-1 bottom-0 rounded-full [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)] transform-gpu dark:[border:1px_solid_rgba(255,255,255,.1)] dark:[box-shadow:0_-20px_80px_-20px_#ffffff1f_inset] shadow-2xl"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                />
              )}
              <motion.span
                className={`relative ${on ? "text-brand" : "text-mute"}`}
                animate={{
                  y: on ? -2 : 0,
                  scale: on ? (pwa ? 1.25 : 1.2) : 1,
                  rotate: on ? [0, -14, 10, 0] : 0,
                }}
                transition={{ duration: 0.45 }}
              >
                <Icon size={pwa ? 24 : 20} />
              </motion.span>
              <span className={`relative font-semibold transition-colors ${on ? "text-brand" : "text-mute"}`}>
                {t(label)}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}