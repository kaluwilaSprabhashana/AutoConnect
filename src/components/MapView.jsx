import { useEffect, useRef } from "react";

const LEAFLET_CSS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
const LEAFLET_JS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";

function loadLeaflet() {
  return new Promise((resolve) => {
    if (window.L) { resolve(window.L); return; }
    if (!document.querySelector(`link[href="${LEAFLET_CSS}"]`)) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = LEAFLET_CSS;
      document.head.appendChild(link);
    }
    if (document.querySelector(`script[src="${LEAFLET_JS}"]`)) {
      const check = setInterval(() => {
        if (window.L) { clearInterval(check); resolve(window.L); }
      }, 50);
      return;
    }
    const script = document.createElement("script");
    script.src = LEAFLET_JS;
    script.async = true;
    script.onload = () => resolve(window.L);
    document.body.appendChild(script);
  });
}

export default function MapView({ markers = [], height = 320, center, zoom = 13 }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    loadLeaflet().then((L) => {
      if (!mounted || !containerRef.current || mapRef.current) return;
      const first = center || (markers[0] ? { lat: markers[0].lat, lng: markers[0].lng } : { lat: 6.9271, lng: 79.8612 });
      const map = L.map(containerRef.current).setView([first.lat, first.lng], zoom);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap",
        maxZoom: 19,
      }).addTo(map);
      mapRef.current = map;
      layerRef.current = L.layerGroup().addTo(map);
      updateMarkers(L);
    });
    return () => { mounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function updateMarkers(L) {
    if (!layerRef.current || !mapRef.current) return;
    layerRef.current.clearLayers();
    const bounds = [];
    markers.forEach((m) => {
      if (typeof m.lat !== "number" || typeof m.lng !== "number") return;
      const el = L.circleMarker([m.lat, m.lng], {
        radius: 9,
        color: m.color || "#3b82f6",
        fillColor: m.color || "#3b82f6",
        fillOpacity: 0.85,
        weight: 3,
      }).bindPopup(m.label || "");
      el.addTo(layerRef.current);
      bounds.push([m.lat, m.lng]);
    });
    if (bounds.length > 1) {
      mapRef.current.fitBounds(bounds, { padding: [40, 40] });
    } else if (bounds.length === 1) {
      mapRef.current.setView(bounds[0], zoom);
    }
  }

  useEffect(() => {
    if (window.L && mapRef.current) updateMarkers(window.L);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(markers)]);

  return <div ref={containerRef} style={{ width: "100%", height, borderRadius: 12, overflow: "hidden" }} />;
}