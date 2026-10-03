/// <reference types="google.maps" />
"use client";

import { useEffect, useRef, useState } from "react";
import { loadGoogleMaps } from "@/lib/google-maps";

export function GameMap() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      await loadGoogleMaps();
      const [{ Map }, { StreetViewCoverageLayer }] = await Promise.all([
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
    }

    init().catch(() => {
      if (!cancelled) setFailed(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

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
      <div className="absolute top-6 left-6 flex max-w-[340px] flex-col gap-1 rounded-3xl border bg-glass px-5 py-4 shadow-panel backdrop-blur-md">
        <h2 className="text-xl leading-7 font-bold">Where to?</h2>
        <p className="text-[15px] leading-[22px] text-muted">
          Click anywhere on the map, then drop into Street View.
        </p>
      </div>
    </div>
  );
}
