/// <reference types="google.maps" />
"use client";

import { useEffect, useRef, useState } from "react";
import { FindingPicker } from "@/components/finding-picker";
import { ApiError, submitFinding } from "@/lib/api";
import { loadGoogleMaps } from "@/lib/google-maps";
import { loadPlayerId } from "@/lib/player";
import { readStreetView } from "@/lib/street-view";
import type { BingoItem } from "@/types/games";

export function GameMap({ gameId, items }: { gameId: string; items: BingoItem[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const panoramaRef = useRef<google.maps.StreetViewPanorama | null>(null);
  const [failed, setFailed] = useState(false);
  const [inStreetView, setInStreetView] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // Found items stay local until PLGEO-45 loads them from the backend.
  const [foundIds, setFoundIds] = useState<string[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const openItems = items.filter((item) => !foundIds.includes(item.id));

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
        // Keeps the zoom buttons clear of "Found it here" at the bottom.
        zoomControlOptions: { position: google.maps.ControlPosition.RIGHT_CENTER },
        enableCloseButton: false,
      });
      panorama.addListener("visible_changed", () => {
        setInStreetView(panorama.getVisible());
        setPickerOpen(false);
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

  useEffect(() => {
    if (!toast) return;
    const timeout = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timeout);
  }, [toast]);

  async function saveFinding(item: BingoItem) {
    const view = panoramaRef.current && readStreetView(panoramaRef.current);
    const playerId = loadPlayerId(gameId);
    if (!view || !playerId) {
      setSaveError(playerId ? "Drop into Street View first." : "You are not a player in this game.");
      return;
    }

    setSaving(true);
    setSaveError(null);
    try {
      await submitFinding(gameId, playerId, item.id, view);
      setToast(`Saved “${item.text}” at this spot`);
      markFound(item);
    } catch (error) {
      if (error instanceof ApiError && error.code === "FINDING_EXISTS") {
        setToast(`“${item.text}” was already saved`);
        markFound(item);
      } else {
        setSaveError(saveErrorMessage(error));
      }
    } finally {
      setSaving(false);
    }
  }

  function markFound(item: BingoItem) {
    setFoundIds((ids) => [...ids, item.id]);
    setPickerOpen(false);
  }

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
        <>
          {/* Hiding the panorama reveals the map, still at its previous position and zoom. */}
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
          {/* bottom-10 leaves the Google logo and terms link below visible, as Google requires. */}
          <div className="absolute inset-x-4 bottom-10 flex flex-col items-center gap-3 md:bottom-8">
            {pickerOpen && (
              <FindingPicker
                items={openItems}
                saving={saving}
                error={saveError}
                onPick={saveFinding}
                onClose={() => setPickerOpen(false)}
              />
            )}
            {openItems.length > 0 ? (
              <button
                type="button"
                aria-expanded={pickerOpen}
                onClick={() => {
                  setSaveError(null);
                  setPickerOpen(!pickerOpen);
                }}
                className="flex h-14 w-full items-center justify-center gap-2.5 rounded-full bg-primary pr-7 pl-[22px] text-[17px] font-bold text-on-primary shadow-panel hover:bg-primary-hover md:w-auto"
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" />
                  <circle cx="12" cy="10" r="2.5" />
                </svg>
                Found it here
              </button>
            ) : (
              <p className="flex h-12 items-center rounded-full border bg-glass px-5 text-[15px] font-semibold shadow-panel backdrop-blur-md">
                All {items.length} found.
              </p>
            )}
          </div>
        </>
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
        {toast && (
          <p className="flex min-h-11 items-center gap-2 rounded-full bg-secondary py-2.5 pr-4 pl-3 text-sm font-semibold text-on-secondary shadow-panel md:h-12 md:pr-5 md:pl-4 md:text-[15px]">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 6 9 17l-5-5" />
            </svg>
            {toast}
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

function saveErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.code === "GAME_NOT_PLAYING") {
    return "The game is no longer running.";
  }
  if (error instanceof ApiError && error.code === "NOT_A_PLAYER") {
    return "You are not a player in this game.";
  }
  return "Could not save. Please try again.";
}

// Roughly 25 px around the click at the current zoom, capped at 100 km.
function searchRadius(zoom: number): number {
  const metersPerPixel = 156_543 / 2 ** zoom;
  return Math.min(100_000, Math.max(50, 25 * metersPerPixel));
}
