"use client";
import Media from "@/components/Media";
import { useT } from "@/lib/useT";
import { useMemo } from "react";
import { Clock, Navigation, Star } from "lucide-react";
import LeafletMap, { type Pin } from "@/components/LeafletMap";
import { artUri } from "@/lib/art";
import { entryLabel, navUrl } from "@/lib/games";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/utils";

export interface SpotLike { id: string; name: string; area: string; description: string; lat: number; lng: number; image_url: string | null; courts: number; surface: string; hours: string; rating: number; features: string[]; price_toman: number; environment: "indoor" | "outdoor" }
export const Pill = ({ children, tone = "line" }: { children: React.ReactNode; tone?: "line" | "brand" | "gold" | "ok" }) => (
  <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-semibold", tone === "brand" ? "bg-brand text-white" : tone === "gold" ? "bg-gold text-black" : tone === "ok" ? "bg-ok/20 text-ok" : "bg-line text-ink")}>{children}</span>
);
export const spotChips = (s: Pick<SpotLike, "environment" | "price_toman" | "surface">) => (
  <><Pill tone="brand">{s.environment === "indoor" ? "Indoor" : "Outdoor"}</Pill><Pill tone={s.price_toman > 0 ? "gold" : "ok"}>{entryLabel(s.price_toman)}</Pill><Pill>{s.surface}</Pill></>
);

// Everything about a spot, with its map. Used by the spot page and by the game page (a game happens at a spot).
export default function SpotInfo({ spot }: { spot: SpotLike }) {
  const t = useT();
  const pins = useMemo<Pin[]>(() => [{
    id: spot.id, lat: spot.lat, lng: spot.lng, title: spot.name,
    html: ""
  }], [spot.id, spot.lat, spot.lng, spot.name]);
  return (
    <div className="space-y-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <Media decoding="async" src={spot.image_url ?? artUri(spot.id)} alt="" className="h-44 w-full rounded-3xl object-cover" />
      <div className="flex items-start justify-between gap-2">
        <div><h2 className="text-xl font-bold leading-tight">{spot.name}</h2><p className="text-sm text-mute">{spot.area}</p></div>
        <span className="flex items-center gap-1 text-sm font-semibold"><Star size={14} className="fill-gold text-gold" />{spot.rating}</span>
      </div>
      <div className="flex flex-wrap gap-1.5">{spotChips(spot)}<Pill>{spot.courts} court{spot.courts > 1 ? "s" : ""}</Pill></div>
      {spot.description && <p className="text-sm text-mute">{spot.description}</p>}
      {spot.hours && <p className="flex items-center gap-2 text-sm"><Clock size={14} className="text-mute" />{spot.hours}</p>}
      {spot.features.length > 0 && <div className="flex flex-wrap gap-1.5">{spot.features.map((f) => <span key={f} className="rounded-full border border-line px-2.5 py-1 text-[11px] text-mute">{f}</span>)}</div>}
      <div className={cn(CARD, "relative z-0 overflow-hidden")}><LeafletMap pins={pins} className="h-56 w-full bg-line" label={`Map of ${spot.name}`} /></div>
      <a href={navUrl(spot.lat, spot.lng)} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 rounded-2xl bg-brand py-3 text-sm font-semibold text-white"><Navigation size={16} />{t("Navigate with Google Maps")}</a>
    </div>
  );
}
