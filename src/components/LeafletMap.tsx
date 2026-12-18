"use client";
import "leaflet/dist/leaflet.css";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { useTheme } from "next-themes";
import type { LayerGroup, Map as LMap, Marker, TileLayer } from "leaflet";

export interface Pin { id: string; lat: number; lng: number; title: string; html?: string; badge?: number }
export interface MapHandle { show: (id: string) => void; locate: () => Promise<string | null> }
const tiles = (dark: boolean) => `https://{s}.basemaps.cartocdn.com/${dark ? "dark_all" : "light_all"}/{z}/{x}/{y}{r}.png`;

// One Leaflet map for the whole app. Popup buttons with data-act / data-id call onAction(act, id).
const LeafletMap = forwardRef<MapHandle, { pins: Pin[]; className?: string; label: string; onAction?: (act: string, id: string) => void; zoom?: number }>(function LeafletMap({ pins, className, label, onAction, zoom = 11 }, ref) {
  const box = useRef<HTMLDivElement>(null), map = useRef<LMap | null>(null), tile = useRef<TileLayer | null>(null), group = useRef<LayerGroup | null>(null), marks = useRef<Record<string, Marker>>({});
  const act = useRef(onAction); act.current = onAction;
  const { resolvedTheme } = useTheme(); const dark = resolvedTheme !== "light";
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!box.current) return;
    let dead = false, m: LMap | undefined;
    void import("leaflet").then((L) => {
      if (dead || !box.current) return;
      m = L.map(box.current, { zoomControl: false, scrollWheelZoom: false }).setView([35.715, 51.39], zoom);
      L.control.zoom({ position: "bottomright" }).addTo(m);
      tile.current = L.tileLayer(tiles(dark), { attribution: "&copy; OpenStreetMap &copy; CARTO", maxZoom: 19, subdomains: "abcd" }).addTo(m);
      group.current = L.layerGroup().addTo(m); map.current = m; setReady(true);
    });
    const el = box.current;
    const click = (e: MouseEvent) => { const t = (e.target as HTMLElement).closest<HTMLElement>("[data-act]"); if (t) { e.preventDefault(); act.current?.(t.dataset.act ?? "", t.dataset.id ?? ""); } };
    el.addEventListener("click", click);
    return () => { dead = true; el.removeEventListener("click", click); m?.remove(); map.current = null; group.current = null; marks.current = {}; setReady(false); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { tile.current?.setUrl(tiles(dark)); }, [dark, ready]);

  useEffect(() => {
    if (!ready || !map.current || !group.current) return;
    let dead = false;
    void import("leaflet").then((L) => {
      if (dead || !map.current || !group.current) return;
      group.current.clearLayers(); marks.current = {};
      pins.forEach((p) => {
        const icon = L.divIcon({ className: "vc-pin", html: `<span><i>🏐</i></span>${p.badge ? `<b>${p.badge}</b>` : ""}`, iconSize: [40, 40], iconAnchor: [20, 40], popupAnchor: [0, -38] });
        const mk = L.marker([p.lat, p.lng], { icon, title: p.title }).addTo(group.current as LayerGroup);
        if (p.html) mk.bindPopup(p.html, { className: "vc-popup", maxWidth: 270, minWidth: 250, closeButton: false, autoPanPadding: [24, 24] });
        marks.current[p.id] = mk;
      });
      if (pins.length > 1) map.current.fitBounds(L.latLngBounds(pins.map((p) => [p.lat, p.lng] as [number, number])), { padding: [36, 36] });
      else if (pins.length === 1) map.current.setView([pins[0].lat, pins[0].lng], 15);
    });
    return () => { dead = true; };
  }, [pins, ready]);

  useImperativeHandle(ref, () => ({
    show: (id) => { const mk = marks.current[id]; if (!mk || !map.current) return; map.current.flyTo(mk.getLatLng(), 15, { duration: 0.9 }); setTimeout(() => mk.openPopup(), 950); },
    locate: () => new Promise<string | null>((done) => {
      if (!navigator.geolocation) { done("Location is not available on this device."); return; }
      navigator.geolocation.getCurrentPosition(async (p) => {
        const L = await import("leaflet");
        if (map.current) { L.circleMarker([p.coords.latitude, p.coords.longitude], { radius: 8, color: "#fff", weight: 3, fillColor: "#1f5fd1", fillOpacity: 1 }).addTo(map.current).bindTooltip("You are here"); map.current.flyTo([p.coords.latitude, p.coords.longitude], 13); }
        done(null);
      }, () => done("Could not get your location. Check the browser permission."), { enableHighAccuracy: true, timeout: 10000 });
    }),
  }), []);

  return <div ref={box} className={className} role="region" aria-label={label} />;
});
export default LeafletMap;
