import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const KNOWN_LOCATIONS = {
  'dy patil': [19.0419, 73.0268],
  wankhede: [18.9389, 72.8258],
  'jio world': [19.0644, 72.8679],
  ncpa: [18.9261, 72.8211],
  'ub city': [12.9716, 77.596],
  indiranagar: [12.9784, 77.6408],
  'cubbon park': [12.9763, 77.5929],
  'canvas laugh': [28.5286, 77.2194],
  'blue note': [19.076, 72.8777],
  'metro convention': [28.6139, 77.209],
  mumbai: [19.076, 72.8777],
  delhi: [28.6139, 77.209],
  prayagraj: [25.4358, 81.8463],
  bengaluru: [12.9716, 77.5946],
  bangalore: [12.9716, 77.5946],
  hyderabad: [17.385, 78.4867],
  chennai: [13.0827, 80.2707],
  kolkata: [22.5726, 88.3639],
  pune: [18.5204, 73.8567],
  jaipur: [26.9124, 75.7873],
};

const GEOCODE_CACHE_KEY = 'evently_geocode_cache';

function readCache() {
  try {
    return JSON.parse(localStorage.getItem(GEOCODE_CACHE_KEY) || '{}');
  } catch {
    return {};
  }
}

function writeCache(cache) {
  try {
    localStorage.setItem(GEOCODE_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore storage quota errors
  }
}

async function resolveVenueCoords(venue) {
  const cleaned = String(venue || '').trim();
  const lower = cleaned.toLowerCase();

  for (const [key, coords] of Object.entries(KNOWN_LOCATIONS)) {
    if (lower.includes(key)) {
      return coords;
    }
  }

  const cache = readCache();
  if (cache[lower]) {
    return cache[lower];
  }

  try {
    const resp = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
        cleaned
      )}`
    );
    const results = await resp.json();
    if (Array.isArray(results) && results.length > 0) {
      const coords = [Number(results[0].lat), Number(results[0].lon)];
      cache[lower] = coords;
      writeCache(cache);
      return coords;
    }
  } catch {
    // Fallback to India center if offline
  }

  return [20.5937, 78.9629];
}

export default function EventMap({ events, onSelectEvent }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersLayerRef = useRef(null);
  const [geocoding, setGeocoding] = useState(false);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return undefined;

    const map = L.map(mapContainerRef.current, {
      center: [20.5937, 78.9629],
      zoom: 5,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return undefined;

    let cancelled = false;
    async function plotMarkers() {
      setGeocoding(true);
      layer.clearLayers();
      const bounds = [];

      for (const ev of events) {
        const coords = await resolveVenueCoords(ev.venue);
        if (cancelled) return;

        bounds.push(coords);
        const icon = L.divIcon({
          className: 'evently-map-pin',
          html: `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9999px;background:#F59E0B;border:2px solid #FFFFFF;box-shadow:0 4px 12px rgba(245,158,11,0.45);"><div style="width:8px;height:8px;border-radius:9999px;background:#0E0F12;"></div></div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });

        const marker = L.marker(coords, { icon }).addTo(layer);
        const popupNode = document.createElement('div');
        popupNode.style.minWidth = '210px';
        popupNode.innerHTML = `
          <div style="font-family:Plus Jakarta Sans,sans-serif;background:#16181D;color:#F8FAFC;border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:10px;">
            <p style="font-weight:700;font-size:14px;margin:0 0 4px 0;color:#FFFFFF;">${ev.name}</p>
            <p style="font-size:12px;color:#94A3B8;margin:0 0 4px 0;">${ev.venue}</p>
            <p style="font-size:12px;font-weight:600;color:#FBBF24;margin:0 0 8px 0;">₹${Number(
              ev.ticket_price
            ).toFixed(2)} • ${ev.seats_available} seats left</p>
            <button type="button" data-book-event="${ev.id}" style="width:100%;padding:6px 10px;border:none;border-radius:9999px;background:#F59E0B;color:#0E0F12;font-size:12px;font-weight:700;cursor:pointer;">Book Tickets</button>
          </div>
        `;

        popupNode
          .querySelector(`[data-book-event="${ev.id}"]`)
          ?.addEventListener('click', () => {
            onSelectEvent?.(ev);
          });

        marker.bindPopup(popupNode);
      }

      if (!cancelled && bounds.length > 0) {
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 12 });
      }
      if (!cancelled) setGeocoding(false);
    }

    plotMarkers();
    return () => {
      cancelled = true;
    };
  }, [events, onSelectEvent]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#16181D] shadow-xl">
      {geocoding && (
        <div className="absolute right-4 top-4 z-[400] rounded-full border border-white/10 bg-[#16181D]/90 px-3 py-1 text-xs font-semibold text-amber-400">
          Locating venues...
        </div>
      )}
      <div ref={mapContainerRef} className="h-[460px] w-full" />
    </div>
  );
}
