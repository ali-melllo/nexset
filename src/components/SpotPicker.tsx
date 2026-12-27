"use client";
import T from "@/components/T";
import { useT } from "@/lib/useT";
import FormSelect from "@/components/FormSelect";
import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import { createPortal } from "react-dom";

export interface PickSpot { id: string; name: string; area: string; country: string; lat: number; lng: number }
function SpotMap({ spots, value, onPick }: { spots: PickSpot[]; value: string; onPick: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null), key = spots.map((s) => s.id).join();
  useEffect(() => {
    let dead = false, remove = () => {};
    void import("leaflet").then((L) => {
      if (dead || !box.current || !spots.length) return;
      const map = L.map(box.current).fitBounds(L.latLngBounds(spots.map((s) => [s.lat, s.lng] as [number, number])), { maxZoom: 14 });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap" }).addTo(map);
      spots.forEach((s) => L.circleMarker([s.lat, s.lng], { radius: 10, color: s.id === value ? "#f5b301" : "#1f5fd1", fillOpacity: 0.8 }).bindTooltip(s.name).on("click", () => onPick(s.id)).addTo(map));
      remove = () => map.remove();
    });
    return () => { dead = true; remove(); };
  }, [key, value]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={box} dir="ltr" className="h-52 shrink-0 rounded-xl" />;
}

export default function SpotPicker({ spots, value, onChange }: { spots: PickSpot[]; value: string; onChange: (id: string) => void }) {
  const tq = useT();
  const tx = useT();
  const [open, setOpen] = useState(false), [country, setCountry] = useState(""), [q, setQ] = useState("");
  const picked = spots.find((s) => s.id === value);
  const list = spots.filter((s) => s.country === country && `${s.name} ${s.area}`.toLowerCase().includes(q.toLowerCase()));
  const box = "w-full rounded-xl border border-line bg-bg p-3 text-base text-ink";
  return (<>
    <button type="button" onClick={() => { setCountry(picked?.country ?? ""); setOpen(true); }} className={`${box} mt-1 text-start`}>{picked ? `${picked.name}, ${picked.area}, ${picked.country}` : tx("Choose a country and spot")}</button>
    {open && createPortal(<div role="dialog" aria-modal="true" aria-label={tq("Choose a spot")} className="pointer-events-auto fixed inset-0 z-[100] flex items-end justify-center bg-black/60 md:items-center">
      <div className="flex max-h-[80dvh] w-full max-w-md flex-col gap-2 rounded-t-3xl bg-bg p-4 md:rounded-3xl">
        <FormSelect required aria-label={tq("Country")} value={country} onChange={(e) => setCountry(e.target.value)} className={box}><option value="">{tx("Choose a country")}</option>{[...new Set(spots.map((s) => s.country))].map((c) => <option key={c}>{c}</option>)}</FormSelect>
        <input aria-label={tx("Search spots")} placeholder={tx("Search spots")} value={q} onChange={(e) => setQ(e.target.value)} className={box} />
        {country && <SpotMap spots={list} value={value} onPick={onChange} />}
        {picked && <p dir="ltr" className="text-xs"><T>{"Lat"}</T>{" "}{picked.lat}, Lng {picked.lng}</p>}
        <div className="min-h-0 space-y-2 overflow-y-auto">{list.map((s) => <button type="button" key={s.id} onClick={() => { onChange(s.id); setOpen(false); }} className={`${box} text-start`}>{s.name}, {s.area}</button>)}
          {country && !list.length && <p className="p-3 text-sm">{tx("No spots match.")}</p>}</div>
        <button type="button" onClick={() => setOpen(false)} className="p-2 text-sm">{tx("Close")}</button>
      </div>
    </div>, document.body)}
  </>);
}
