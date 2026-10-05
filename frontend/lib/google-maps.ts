const callbackName = "__globingoMapsLoaded";

let loading: Promise<void> | undefined;

// Adds the Maps JavaScript API script once; afterwards use google.maps.importLibrary().
export function loadGoogleMaps(): Promise<void> {
  loading ??= new Promise<void>((resolve, reject) => {
    const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!key) {
      reject(new Error("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is not set."));
      return;
    }

    (window as unknown as Record<string, () => void>)[callbackName] = resolve;

    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&loading=async&callback=${callbackName}`;
    script.async = true;
    script.onerror = () => reject(new Error("Google Maps could not be loaded."));
    document.head.append(script);
  }).catch((error: unknown) => {
    // Allow a later call to retry.
    loading = undefined;
    throw error;
  });

  return loading;
}
