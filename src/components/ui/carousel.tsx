"use client";
import * as React from "react";
import useEmblaCarousel, { type UseEmblaCarouselType } from "embla-carousel-react";
import { cn } from "@/lib/utils";

// Minimal shadcn-style carousel (same API as `npx shadcn add carousel`, without the arrow buttons). Needs: npm i embla-carousel-react
export type CarouselApi = NonNullable<UseEmblaCarouselType[1]>;
type Opts = Parameters<typeof useEmblaCarousel>[0];
const Ctx = React.createContext<UseEmblaCarouselType[0] | null>(null);

export function Carousel({ opts, setApi, className, children, ...p }: React.ComponentProps<"div"> & { opts?: Opts; setApi?: (api: CarouselApi) => void }) {
  const [ref, api] = useEmblaCarousel({ axis: "x", ...opts });
  React.useEffect(() => { if (api && setApi) setApi(api); }, [api, setApi]);
  const onKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); api?.scrollPrev(); } else if (e.key === "ArrowRight") { e.preventDefault(); api?.scrollNext(); }
  };
  return <Ctx.Provider value={ref}><div onKeyDownCapture={onKey} role="region" aria-roledescription="carousel" className={cn("relative", className)} {...p}>{children}</div></Ctx.Provider>;
}
export function CarouselContent({ className, ...p }: React.ComponentProps<"div">) {
  const ref = React.useContext(Ctx);
  return <div ref={ref} className="h-full overflow-hidden"><div className={cn("flex h-full", className)} {...p} /></div>;
}
export function CarouselItem({ className, ...p }: React.ComponentProps<"div">) {
  return <div role="group" aria-roledescription="slide" className={cn("min-w-0 shrink-0 grow-0 basis-full", className)} {...p} />;
}