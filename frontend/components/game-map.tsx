/// <reference types="google.maps" />
"use client";

import { useEffect, useRef, useState } from "react";
import { loadGoogleMaps } from "@/lib/google-maps";

export function GameMap() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const [inStreetView, setInStreetView] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      await loadGoogleMaps();
      const [{ Map }, { StreetViewCoverageLayer, StreetViewService }] = await Promise.all([
        google.maps.importLibrary("maps") as Promise<google.maps.MapsLibrary>,
        google.maps.importLibrary("streetView") as Promise<google.maps.StreetViewLibrary>,
      ]);
      if (cancelled || !containerRef.current) return;

      const map = new Map(containerRef.current, {
        center: { lat: 20, lng: 0 },
        zoom: 2,
        minZoom: 2,
        disableDefaultUI: true,
        zoomControl: true,
        clickableIcons: false,
        gestureHandling: "greedy",
        colorScheme: "FOLLOW_SYSTEM",
      });
      // Blue overlay on every road that has Street View imagery.
      new StreetViewCoverageLayer().setMap(map);

      // The map's built-in panorama covers the map while it is visible.
      const panorama = map.getStreetView();
      panorama.setOptions({
        disableDefaultUI: true,
        linksControl: true,
        zoomControl: true,
        enableCloseButton: false,
      });
      panorama.addListener("visible_changed", () => {
        setInStreetView(panorama.getVisible());
      });

      const service = new StreetViewService();
      map.addListener("click", async (event: google.maps.MapMouseEvent) => {
        if (!event.latLng) return;
        try {
          const { data } = await service.getPanorama({
            location: event.latLng,
            radius: searchRadius(map.getZoom() ?? 2),
            preference: "nearest",
            sources: ["google"],
          });
          panorama.setPano(data.location!.pano);
          panorama.setPov({ heading: 0, pitch: 0 });
          panorama.setVisible(true);
        } catch {
          setNotice("No Street View nearby. Click closer to a blue line.");
        }
      });
    }

    init().catch(() => {
      if (!cancelled) setFailed(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => setNotice(null), 3000);
    return () => clearTimeout(timeout);
  }, [notice]);

  if (failed) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-center font-semibold text-muted">
        The map could not be loaded. Reload the page to try again.
      </div>
    );
  }

  return (
    <div className="relative h-full">
      <div ref={containerRef} className="h-full" />
      {!inStreetView && (
        <div className="absolute top-6 left-6 flex max-w-[340px] flex-col gap-1 rounded-3xl border bg-glass px-5 py-4 shadow-panel backdrop-blur-md">
          <h2 className="text-xl leading-7 font-bold">Where to?</h2>
          <p className="text-[15px] leading-[22px] text-muted">
            Click anywhere on the map, then drop into Street View.
          </p>
        </div>
      )}
      {/* Always rendered so screen readers announce the notice when it appears. */}
      <div role="status" className="pointer-events-none absolute inset-x-0 bottom-8 flex justify-center">
        {notice && (
          <p className="flex h-12 items-center rounded-full border bg-glass px-5 text-[15px] font-semibold shadow-panel backdrop-blur-md">
            {notice}
          </p>
        )}
      </div>
    </div>
  );
}

// Roughly 25 px around the click at the current zoom, capped at 100 km.
function searchRadius(zoom: number): number {
  const metersPerPixel = 156_543 / 2 ** zoom;
  return Math.min(100_000, Math.max(50, 25 * metersPerPixel));
}
