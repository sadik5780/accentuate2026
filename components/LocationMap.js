'use client';

import { useEffect, useRef } from 'react';

/**
 * Leaflet map. Leaflet touches `window`, so the library is loaded
 * dynamically inside useEffect (client-only). The wrapper div renders
 * on the server as an empty box; Leaflet paints into it after hydration.
 *
 * Two pitfalls this component handles:
 *   1. Icon URLs — Leaflet's default marker images are looked up
 *      relative to the CSS file; with a CDN stylesheet we need to point
 *      them back at the CDN manually.
 *   2. Container sizing — if the parent's height changes after the map
 *      initialises (web fonts, layout reflow, responsive breakpoints),
 *      Leaflet keeps the stale size. A ResizeObserver + invalidateSize()
 *      keeps the tiles filling the whole box.
 *
 * The parent element MUST have a definite height (pixels / vh / fixed
 * flex child). `h-full` on its own does not work because Leaflet reads
 * the computed height at init time.
 */
export default function LocationMap({
  center = [19.893197105704186, 75.31499216931489],   // Bruneck / Brunico, South Tyrol
  zoom = 15,
  popup = 'Accentuate · Private Dining'
}) {
  const nodeRef = useRef(null);
  const mapRef  = useRef(null);

  useEffect(() => {
    if (!nodeRef.current || mapRef.current) return;

    let cancelled = false;
    let resizeObserver;

    (async () => {
      let L;
      try {
        L = (await import('leaflet')).default;
      } catch (err) {
        console.error('[LocationMap] Failed to load leaflet. Did you run `npm install`?', err);
        return;
      }
      if (cancelled || !nodeRef.current) return;

      // Leaflet's L.Icon.Default overrides _getIconUrl to prepend a
      // runtime-detected `imagePath` to whatever URL we supply. That
      // path detection breaks inside a bundler (Next.js), and our
      // absolute unpkg URLs end up as `undefined/https://...` → 404.
      // Deleting the override forces Leaflet to fall back to the
      // parent L.Icon._getIconUrl, which returns options.iconUrl
      // verbatim — which is what we want.
      delete L.Icon.Default.prototype._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png'
      });

      const map = L.map(nodeRef.current, {
        zoomControl: true,
        scrollWheelZoom: false,
        attributionControl: true
      }).setView(center, zoom);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map);

      L.marker(center).addTo(map).bindPopup(popup);

      mapRef.current = map;

      // Poke Leaflet once layout has settled (web fonts, flex sizing).
      requestAnimationFrame(() => map.invalidateSize());
      setTimeout(() => map.invalidateSize(), 250);

      // And whenever the container itself changes size.
      if (typeof ResizeObserver !== 'undefined' && nodeRef.current) {
        resizeObserver = new ResizeObserver(() => map.invalidateSize());
        resizeObserver.observe(nodeRef.current);
      }
    })();

    return () => {
      cancelled = true;
      if (resizeObserver) resizeObserver.disconnect();
      if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; }
    };
  }, [center, zoom, popup]);

  return <div ref={nodeRef} style={{ width: '100%', height: '100%' }} />;
}
