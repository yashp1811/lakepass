"use client";

import { useEffect, useRef } from "react";

export type MapMarina = {
  id: number;
  name: string;
  lake: string;
  city: string;
  state: string;
  lat: number;
  lng: number;
  brandColor: string;
  boatCount: number;
};

declare global {
  interface Window {
    L?: any;
  }
}

const LEAFLET_CSS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
const LEAFLET_JS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";

function ensureLeaflet(): Promise<any> {
  return new Promise((resolve) => {
    if (window.L) return resolve(window.L);
    if (!document.querySelector(`link[href="${LEAFLET_CSS}"]`)) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = LEAFLET_CSS;
      document.head.appendChild(link);
    }
    let script = document.querySelector<HTMLScriptElement>(`script[src="${LEAFLET_JS}"]`);
    if (!script) {
      script = document.createElement("script");
      script.src = LEAFLET_JS;
      document.body.appendChild(script);
    }
    script.addEventListener("load", () => resolve(window.L));
    if (window.L) resolve(window.L);
  });
}

export default function MarinaMap({ marinas }: { marinas: MapMarina[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);

  useEffect(() => {
    let cancelled = false;
    ensureLeaflet().then((L) => {
      if (cancelled || !ref.current || mapRef.current) return;
      const map = L.map(ref.current, { scrollWheelZoom: false });
      mapRef.current = map;
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contributors",
        maxZoom: 18,
      }).addTo(map);

      const latlngs: [number, number][] = [];
      for (const m of marinas) {
        latlngs.push([m.lat, m.lng]);
        const marker = L.circleMarker([m.lat, m.lng], {
          radius: 11,
          color: "#fff",
          weight: 2,
          fillColor: m.brandColor,
          fillOpacity: 1,
        }).addTo(map);
        marker.bindPopup(
          `<strong>${m.name}</strong><br/>${m.lake} · ${m.city}, ${m.state}<br/>${m.boatCount} boats · <a href="/search?lake=${encodeURIComponent(m.lake)}">View boats</a>`
        );
      }
      if (latlngs.length > 1) {
        map.fitBounds(latlngs, { padding: [50, 50] });
      } else if (latlngs.length === 1) {
        map.setView(latlngs[0], 11);
      } else {
        map.setView([35.5, -95], 6);
      }
    });
    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [marinas]);

  return (
    <div
      ref={ref}
      className="w-full h-[420px] rounded-2xl overflow-hidden border border-slate-200 z-0"
      role="application"
      aria-label="Map of partner marinas"
    />
  );
}
