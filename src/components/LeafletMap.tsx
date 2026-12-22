"use client";
import "leaflet/dist/leaflet.css";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { CircleMarker, LayerGroup, Map as LMap, Marker, TileLayer } from "leaflet";
import { cn } from "@/lib/utils";

export interface Pin {
  id: string;
  lat: number;
  lng: number;
  title: string;
  html: string;
  badge?: number;
}

export interface MapHandle {
  show(id: string): void;
  locate(): Promise<string | null>;
}

// Esri Gray Canvas — keyless for both themes. Note the {z}/{y}/{x} order.
const TILES = {
  light:
    "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
  dark:
    "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
} as const;

function useIsDark() {
  const [dark, setDark] = useState(
    () => typeof document !== "undefined" && document.documentElement.classList.contains("dark")
  );
  useEffect(() => {
    const root = document.documentElement;
    const read = () => setDark(root.classList.contains("dark"));
    read();
    const obs = new MutationObserver(read);
    obs.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);
  return dark;
}

/* ---- custom pin ---- */
const pinCss = `
.vc-pin { background: transparent !important; border: none !important; }
.vc-pin-inner {
  position: relative;
  width: 36px;
  height: 46px;
  filter: drop-shadow(0 6px 10px rgba(0,0,0,.35));
  transform-origin: 50% 100%;
  transition: transform 150ms ease;
}
.vc-pin-inner:hover { transform: scale(1.08); }
.vc-pin-badge {
  position: absolute;
  top: -4px;
  right: -6px;
  min-width: 20px;
  height: 20px;
  padding: 0 5px;
  border-radius: 9999px;
  background: #ffd21f;
  color: #000;
  font: 800 11px/20px system-ui, sans-serif;
  text-align: center;
  box-shadow: 0 0 0 2px var(--bg, #fff), 0 2px 6px rgba(0,0,0,.3);
}
`;

const pinHtml = (badge?: number) => badge &&  badge > 0 ? `
<div class="vc-pin-inner">
  <svg xmlns="http://www.w3.org/2000/svg" width="36" height="46" viewBox="0 0 36 46" aria-hidden="true">
    <path d="M18 1 C8.06 1 1 8.06 1 18 C1 29 15 41 18 45 C21 41 35 29 35 18 C35 8.06 27.94 1 18 1 Z"
          fill="#1f5fd1" stroke="white" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="18" cy="18" r="7.5" fill="white"/>
    <circle cx="18" cy="18" r="3.2" fill="#1f5fd1"/>
  </svg>
</div>`:`<span class="vc-pin-badge">${badge}</span>`;

const iconFor = (L: typeof import("leaflet"), badge?: number) =>
  L.divIcon({
    className: "vc-pin",
    html: pinHtml(badge),
    iconSize: [36, 46],
    iconAnchor: [18, 45],
    popupAnchor: [0, -50],
  });

const LeafletMap = forwardRef<
  MapHandle,
  {
    pins: Pin[];
    onAction?: (act: string, id: string) => void;
    className?: string;
    label?: string;
  }
>(function LeafletMap({ pins, onAction, className, label }, ref) {
  const elRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LMap | null>(null);
  const layerRef = useRef<TileLayer | null>(null);
  const groupRef = useRef<LayerGroup | null>(null);
  const markersRef = useRef<Map<string, Marker>>(new Map());
  const meRef = useRef<CircleMarker | null>(null);
  const onActionRef = useRef(onAction);
  const sigRef = useRef("");
  const [ready, setReady] = useState(false);
  const dark = useIsDark();
  const darkRef = useRef(dark);

  onActionRef.current = onAction;
  darkRef.current = dark;

  // Init once
  useEffect(() => {
    let cancelled = false;
    let cleanup: (() => void) | undefined;

    void import("leaflet").then((L) => {
      if (cancelled || !elRef.current) return;

      const map = L.map(elRef.current, {
        zoomControl: false,
        attributionControl: false,
        wheelDebounceTime: 20,
      }).setView([35.715, 51.39], 11);

      layerRef.current = L.tileLayer(darkRef.current ? TILES.dark : TILES.light, {
        maxZoom: 19,
        maxNativeZoom: 16,
      }).addTo(map);

      groupRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;

      const container = map.getContainer();
      const onClick = (ev: MouseEvent) => {
        const el = (ev.target as Element | null)?.closest?.("[data-act]");
        if (!el) return;
        const act = el.getAttribute("data-act");
        const id = el.getAttribute("data-id");
        if (act && id) {
          ev.preventDefault();
          onActionRef.current?.(act, id);
        }
      };
      container.addEventListener("click", onClick);

      const ro = new ResizeObserver(() => map.invalidateSize());
      ro.observe(container);
      const t = window.setTimeout(() => map.invalidateSize(), 120);

      cleanup = () => {
        container.removeEventListener("click", onClick);
        ro.disconnect();
        window.clearTimeout(t);
        try {
          map.stop();
          map.off();
          map.remove();
        } catch {
          /* already torn down */
        }
        mapRef.current = null;
        layerRef.current = null;
        groupRef.current = null;
        markersRef.current.clear();
      };

      setReady(true);
    });

    return () => {
      cancelled = true;
      cleanup?.();
      setReady(false);
    };
  }, []);

  // Switch basemap when the theme class changes
  useEffect(() => {
    layerRef.current?.setUrl(dark ? TILES.dark : TILES.light);
  }, [dark]);

  // Sync pins. If the id set is unchanged, only refresh popup/icon
  // (avoids re-fitting the view on live badge updates).
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;

    void import("leaflet").then((L) => {
      const map = mapRef.current;
      const group = groupRef.current;
      if (cancelled || !map || !group) return;

      const sig = pins.map((p) => p.id).sort().join("|");
      const same = sig === sigRef.current && markersRef.current.size === pins.length;

      if (same) {
        pins.forEach((p) => {
          const m = markersRef.current.get(p.id);
          if (!m) return;
          m.setPopupContent(p.html);
          m.setIcon(iconFor(L, p.badge));
        });
        return;
      }

      group.clearLayers();
      markersRef.current.clear();

      pins.forEach((p) => {
        const marker = L.marker([p.lat, p.lng], {
          icon: iconFor(L, p.badge),
          title: p.title,
        })
          .bindPopup(p.html, {
            className: "vc-popup",
            maxWidth: 270,
            minWidth: 250,
            closeButton: false,
            autoPanPadding: [24, 24],
          });
        group.addLayer(marker);
        markersRef.current.set(p.id, marker);
      });

      if (pins.length > 0) {
        map.fitBounds(
          L.latLngBounds(pins.map((p) => [p.lat, p.lng] as [number, number])),
          { padding: [56, 56], maxZoom: 14 }
        );
      }

      sigRef.current = sig;
    });

    return () => {
      cancelled = true;
    };
  }, [pins, ready]);

  useImperativeHandle(
    ref,
    () => ({
      show(id: string) {
        const map = mapRef.current;
        const m = markersRef.current.get(id);
        if (!map || !m) return;
        map.flyTo(m.getLatLng(), Math.max(map.getZoom(), 15), { duration: 0.9 });
        window.setTimeout(() => {
          if (mapRef.current === map) m.openPopup();
        }, 950);
      },
      locate() {
        return new Promise<string | null>((resolve) => {
          if (!navigator.geolocation) {
            resolve("Location is not available on this device.");
            return;
          }
          navigator.geolocation.getCurrentPosition(
            async (pos) => {
              const L = await import("leaflet");
              const map = mapRef.current;
              if (!map) {
                resolve(null);
                return;
              }
              const ll: [number, number] = [pos.coords.latitude, pos.coords.longitude];
              meRef.current?.remove();
              meRef.current = L.circleMarker(ll, {
                radius: 8,
                color: "#fff",
                weight: 3,
                fillColor: "#1f5fd1",
                fillOpacity: 1,
              })
                .addTo(map)
                .bindTooltip("You are here");
              map.flyTo(ll, 14);
              resolve(null);
            },
            () => resolve("Could not get your location. Check the browser permission."),
            { enableHighAccuracy: true, timeout: 10000 }
          );
        });
      },
    }),
    []
  );

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: pinCss }} />
      <div
        ref={elRef}
        role="region"
        aria-label={label}
        className={cn("z-0", className)}
      />
    </>
  );
});

export default LeafletMap;