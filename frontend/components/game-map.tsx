/// <reference types="google.maps" />
"use client";

import { type RefObject, useEffect, useRef, useState } from "react";
import { loadGoogleMaps } from "@/lib/google-maps";

export type Toast = { text: string; saved: boolean };

// The world map and its Street View; the bingo board saves what the panorama shows.
export function GameMap(props: {
  panoramaRef: RefObject<google.maps.StreetViewPanorama | null>;
  inStreetView: boolean;
  onStreetViewChange: (visible: boolean) => void;
  toast: Toast | null;
}) {
  const { panoramaRef, inStreetView, onStreetViewChange, toast } = props;
  const containerRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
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
      panoramaRef.current = panorama;
      panorama.setOptions({
        disableDefaultUI: true,
        linksControl: true,
        zoomControl: true,
        zoomControlOptions: { position: google.maps.ControlPosition.RIGHT_CENTER },
        enableCloseButton: false,
      });
      panorama.addListener("visible_changed", () => onStreetViewChange(panorama.getVisible()));

      const service = new StreetViewService();
      map.addListener("click", async (event: google.maps.MapMouseEvent) => {
        if (!event.latLng) return;
        try {
          const { data } = await service.getPanorama({
            location: event.latLng,
            radius: searchRadius(map.getZoom() ?? 2),
            preference: "nearest",
            sources: ["default"],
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
  }, [panoramaRef, onStreetViewChange]);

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
      {/* isolate keeps Google's z-indexes below our overlays. */}
      <div ref={containerRef} className="isolate h-full" />
      {inStreetView ? (
        // Hiding the panorama reveals the map, still at its previous position and zoom.
        <button
          type="button"
          onClick={() => panoramaRef.current?.setVisible(false)}
          className="absolute top-4 left-4 flex h-12 items-center gap-2 rounded-full border bg-glass pr-5 pl-3.5 text-[15px] font-semibold shadow-panel backdrop-blur-md md:top-6 md:left-6"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          Back to map
        </button>
      ) : (
        <div className="absolute inset-x-4 top-4 flex flex-col gap-1 rounded-3xl border bg-glass px-4 py-3 shadow-panel backdrop-blur-md md:inset-x-auto md:top-6 md:left-6 md:max-w-[340px] md:px-5 md:py-4">
          <h2 className="text-[17px] leading-6 font-bold md:text-xl md:leading-7">Where to?</h2>
          <p className="text-sm text-muted md:text-[15px] md:leading-[22px]">
            <span className="md:hidden">Tap anywhere on the map, then drop in.</span>
            <span className="max-md:hidden">Click anywhere on the map, then drop into Street View.</span>
          </p>
        </div>
      )}
      <div role="status" className="pointer-events-none absolute inset-x-4 top-[72px] flex justify-center md:top-6">
        {toast?.saved && (
          <p className="flex min-h-11 items-center gap-2 rounded-full bg-secondary py-2.5 pr-4 pl-3 text-sm font-semibold text-on-secondary shadow-panel md:h-12 md:pr-5 md:pl-4 md:text-[15px]">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 6 9 17l-5-5" />
            </svg>
            {toast.text}
          </p>
        )}
        {toast && !toast.saved && (
          <p className="flex min-h-11 items-center rounded-full border bg-glass px-5 py-2.5 text-sm font-semibold shadow-panel backdrop-blur-md md:h-12 md:text-[15px]">
            {toast.text}
          </p>
        )}
      </div>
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
