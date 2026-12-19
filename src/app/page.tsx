"use client";
import Image from "next/image";
import HomeLive from "@/components/HomeLive";
import { ChatButton } from "@/components/Chat";
import { BRAND } from "@/config/brand";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

function useIsPWA() {
  const [pwa, setPwa] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(display-mode: standalone)");
    const check = () =>
      setPwa(mq.matches || (window.navigator as any).standalone === true);
    check();
    mq.addEventListener?.("change", check);
    return () => mq.removeEventListener?.("change", check);
  }, []);
  return pwa;
}

export default function Page() {
  const pwa = useIsPWA();

  return (
    <section
      aria-labelledby="hero-title"
      className={cn(pwa ? "mt-0" : "", "relative isolate scrollbar-none [&::-webkit-scrollbar]:hidden flex min-h-[clamp(25rem,76svh,41rem)] flex-col justify-end overflow-hidden! ")}
    >
      <Image
        src="/images/hero.webp"
        alt="Friends gathered around a volleyball net under a lit canopy at night"
        fill
        priority
        sizes="(min-width: 768px) 80vw, 100vw"
        className="object-cover object-[50%_10%] opacity-70 "
      />

      <ChatButton />
      <div
        aria-hidden
        className="absolute inset-0 bg-linear-to-t from-bg via-bg/40 to-bg/20"
      />
<div
        aria-hidden
        className="absolute inset-0 bg-linear-to-b from-bg/90 via-bg/20 to-bg/20"
      />

      <div className="relative z-10 flex w-full min-w-0 flex-col gap-3 px-5 md:px-10 md:pt-16 md:pb-10">
        <h1
          id="hero-title"
          className="max-w-xl text-center text-balance text-2xl font-bold leading-tight md:text-6xl"
        >
          {BRAND.tagline}
        </h1>
        <p className="px-5 text-center text-pretty text-xs text-mute md:text-sm">
          Pick your days, claim your spot on the court and keep the night games going.
        </p>
        <div className="mt-1">
          <HomeLive />
        </div>
      </div>
    </section>
  );
}