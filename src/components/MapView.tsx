import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { useNavigate } from 'react-router-dom';
import type { LatLng } from '../lib/geo';

export interface MapItem { id: string; name: string; lat: number; lng: number }

export function MapView({ center, items }: { center: LatLng; items: MapItem[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!ref.current || map.current) return;
    map.current = L.map(ref.current, { zoomControl: true, attributionControl: true }).setView([center.lat, center.lng], 13);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; OpenStreetMap',
    }).addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);
    return () => { map.current?.remove(); map.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const m = map.current;
    const g = layer.current;
    if (!m || !g) return;
    g.clearLayers();
    const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
    L.marker([center.lat, center.lng], {
      icon: L.divIcon({ className: '', html: '<span class="pin me">Vos</span>' }), keyboard: false,
    }).addTo(g);
    for (const it of items) {
      L.marker([it.lat, it.lng], { icon: L.divIcon({ className: '', html: `<span class="pin">${esc(it.name)}</span>` }), title: it.name })
        .on('click', () => navigate(`/c/${it.id}`))
        .addTo(g);
    }
    m.setView([center.lat, center.lng], m.getZoom());
  }, [center, items, navigate]);

  return <div ref={ref} className="map" role="region" aria-label="Mapa de comercios cercanos" />;
}
