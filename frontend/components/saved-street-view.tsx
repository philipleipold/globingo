/// <reference types="google.maps" />
"use client";

import { useEffect, useRef, useState } from "react";
import { loadGoogleMaps } from "@/lib/google-maps";
import type { StreetViewState } from "@/types/games";

// Rebuilds a saved view. Players can look around but not walk away from the spot.
export function SavedStreetView({ view }: { view: StreetViewState }) {
  const { panoId, heading, pitch, zoom } = view;
  const containerRef = useRef<HTMLDivElement>(null);
  const panoramaRef = useRef<google.maps.StreetViewPanorama | null>(null);
  const viewRef = useRef(view);
  const [failed, setFailed] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  // One panorama for the component's lifetime; changing views reuses it.
  useEffect(() => {
    let cancelled = false;

    async function init() {
      await loadGoogleMaps();
      const { StreetViewPanorama } = (await google.maps.importLibrary(
        "streetView",
      )) as google.maps.StreetViewLibrary;
      if (cancelled || !containerRef.current) return;

      const panorama = new StreetViewPanorama(containerRef.current, {
        disableDefaultUI: true,
        zoomControl: true,
        clickToGo: false,
        linksControl: false,
        showRoadLabels: false,
        scrollwheel: false,
        disableDoubleClickZoom: true,
        motionTracking: false,
      });
      // Google removes imagery now and then, so a saved pano ID can stop working.
      panorama.addListener("status_changed", () => {
        setUnavailable(panorama.getStatus() !== google.maps.StreetViewStatus.OK);
      });
      panoramaRef.current = panorama;
      showView(panorama, viewRef.current);
    }

    init().catch(() => {
      if (!cancelled) setFailed(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    viewRef.current = { panoId, heading, pitch, zoom };
    if (panoramaRef.current) showView(panoramaRef.current, viewRef.current);
  }, [panoId, heading, pitch, zoom]);

  if (failed) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-center font-semibold text-muted">
        Street View could not be loaded. Reload the page to try again.
      </div>
    );
  }

  return (
    <div className="relative h-full">
      {/* isolate keeps Google's z-indexes below the notice. */}
      <div ref={containerRef} className="isolate h-full" />
      {unavailable && (
        <p className="absolute inset-0 flex items-center justify-center bg-surface p-6 text-center font-semibold text-muted">
          This Street View is no longer available.
        </p>
      )}
    </div>
  );
}

function showView(panorama: google.maps.StreetViewPanorama, view: StreetViewState) {
  panorama.setPano(view.panoId);
  panorama.setPov({ heading: view.heading, pitch: view.pitch });
  panorama.setZoom(view.zoom);
  panorama.setVisible(true);
}
