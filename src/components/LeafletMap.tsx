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

const pinHtml = (badge?: number) => badge && badge > 0 ?
 `<svg height="40" width="40" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" version="1.1" id="Layer_1"  viewBox="0 0 419.585 419.585" xml:space="preserve" width="512" height="512">
<g>
	<circle style="fill:#0071CE;" cx="209.805" cy="209.782" r="209.78"/>
	<circle style="fill:#E8E8E8;" cx="209.805" cy="209.782" r="209.78"/>
	<g>
		<path style="fill:#00B3E3;" d="M209.805,0.002c-31.97,0-62.262,7.164-89.379,19.955c94.548-6.881,175.748,30.945,218.085,88.311    l0.002,0.006c6.819-15.469,12.042-32.537,15.255-51.063C316.199,21.748,265.544,0.002,209.805,0.002z"/>
		<path style="fill:#00B3E3;" d="M294.424,170.758C246.716,106.037,149.553,66.156,39.546,87.224    c-15.815,21.932-27.496,47.038-33.905,74.185c87.882-32.288,169.337-2.957,204.164,48.373    c29.157-2.119,59.264-15.648,84.621-39.02L294.424,170.758z"/>
	</g>
	<g>
		<path style="fill:#0071CE;" d="M391.48,314.671c15.985-27.688,24.927-57.504,27.408-87.383    C377.573,312.61,304.216,364.017,233.367,372l-0.007-0.001c9.987,13.639,22.158,26.697,36.596,38.742    C319.45,395.937,363.611,362.941,391.48,314.671z"/>
		<path style="fill:#0071CE;" d="M201.292,302.575c79.904-8.957,163.023-73.162,199.782-178.964    c-11.087-24.662-26.988-47.332-47.294-66.455c-15.979,92.253-82.107,148.13-143.975,152.625    c-12.743,26.311-16.08,59.148-8.518,92.794H201.292z"/>
	</g>
	<g>
		<path style="fill:#0071CE;" d="M28.132,314.671c15.984,27.688,37.336,50.339,61.972,67.428    C36.87,303.657,29.028,214.424,57.54,149.076l0.004-0.006c-16.805,1.83-34.199,5.842-51.85,12.322    C-6.231,211.658,0.263,266.4,28.132,314.671z"/>
		<path style="fill:#FFC843;" d="M57.54,149.079c-28.512,65.347-20.669,154.579,32.563,233.02l0,0    c29.384,20.382,63.446,32.832,98.694,36.409c-73.25-84.734-87.291-188.819-55.098-262.497l0.002-0.003    c-22.885-7.143-48.744-9.92-76.158-6.938L57.54,149.079z"/>
		<path style="fill:#0071CE;" d="M133.7,156.011c-32.193,73.678-18.15,177.763,55.098,262.499c26.9,2.728,54.484,0.293,81.198-7.73    c-71.903-59.965-87.232-145.172-60.191-200.998c-16.413-24.191-43.184-43.5-76.104-53.773L133.7,156.011z"/>
	</g>
</g>
` 
 : `<div class="vc-pin-inner">
  <svg xmlns="http://www.w3.org/2000/svg" width="36" height="46" viewBox="0 0 36 46" aria-hidden="true">
    <path d="M18 1 C8.06 1 1 8.06 1 18 C1 29 15 41 18 45 C21 41 35 29 35 18 C35 8.06 27.94 1 18 1 Z"
          fill="#1f5fd1" stroke="white" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="18" cy="18" r="7.5" fill="white"/>
    <circle cx="18" cy="18" r="3.2" fill="#1f5fd1"/>
  </svg>
</div>`;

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
  const drawRef = useRef<(() => void) | null>(null);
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
        markersRef.current.set(p.id, marker);
      });

      if (pins.length > 0) {
        map.fitBounds(
          L.latLngBounds(pins.map((p) => [p.lat, p.lng] as [number, number])),
          { padding: [56, 56], maxZoom: 14 }
        );
      }

      // Below zoom 15, nearby pins (same 64px cell) are shown as one numbered cluster.
      const draw = () => {
        const zoom = map.getZoom();
        const cells = new Map<string, Marker[]>();
        // Only pins in (or just outside) the visible area are drawn.
        const view = map.getBounds().pad(0.5);
        markersRef.current.forEach((m, id) => {
          if (!view.contains(m.getLatLng())) return;
          const pt = map.project(m.getLatLng(), zoom);
          const key = zoom >= 15 ? id : `${Math.floor(pt.x / 64)}:${Math.floor(pt.y / 64)}`;
          cells.set(key, [...(cells.get(key) ?? []), m]);
        });
        // Change only what differs, so an open popup stays open while the map pans.
        const keep = new Set<unknown>([...cells.values()].filter((l) => l.length === 1).map((l) => l[0]));
        group.getLayers().forEach((layer) => { if (!keep.has(layer)) group.removeLayer(layer); });
        cells.forEach((list) => {
          if (list.length === 1) { if (!group.hasLayer(list[0])) group.addLayer(list[0]); return; }
          const bounds = L.latLngBounds(list.map((m) => m.getLatLng()));
          const icon = L.divIcon({ className: "", iconSize: [40, 40], html: `<span style="display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:#1f5fd1;color:#fff;font-weight:700;border:3px solid #fff">${list.length}</span>` });
          group.addLayer(L.marker(bounds.getCenter(), { icon, title: `${list.length} spots` }).on("click", () => map.flyTo(bounds.getCenter(), Math.min(zoom + 3, 16))));
        });
      };
      if (drawRef.current) map.off("moveend", drawRef.current);
      drawRef.current = draw;
      map.on("moveend", draw); // fires after zooming too
      draw();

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