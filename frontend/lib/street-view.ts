/// <reference types="google.maps" />
import type { StreetViewState } from "@/types/games";

// Returns null while the map is shown instead of a panorama.
export function readStreetView(
  panorama: google.maps.StreetViewPanorama,
): StreetViewState | null {
  const panoId = panorama.getPano();
  if (!panorama.getVisible() || !panoId) return null;

  const { heading, pitch } = panorama.getPov();
  return { panoId, heading, pitch, zoom: panorama.getZoom() };
}
