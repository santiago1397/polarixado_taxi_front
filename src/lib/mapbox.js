export const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;

// NJ + NY bounding box (approx)
export const NJ_NY_BBOX = [-75.6, 38.9, -71.8, 45.1];

export async function geocodeSearch(query, { limit = 5, proximity } = {}) {
  if (!query) return [];
  const params = new URLSearchParams({
    access_token: MAPBOX_TOKEN,
    autocomplete: "true",
    country: "US",
    bbox: NJ_NY_BBOX.join(","),
    limit: String(limit),
  });
  if (proximity) params.set("proximity", `${proximity[0]},${proximity[1]}`);
  const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?${params}`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = await res.json();
  return (data.features || []).map((f) => ({
    id: f.id,
    address: f.place_name,
    lng: f.center[0],
    lat: f.center[1],
  }));
}

export async function reverseGeocode(lng, lat) {
  const params = new URLSearchParams({ access_token: MAPBOX_TOKEN, limit: "1" });
  const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?${params}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = await res.json();
  const f = data.features?.[0];
  if (!f) return null;
  return { address: f.place_name, lng, lat };
}

export async function fetchRoute(origin, destination) {
  const coords = `${origin.lng},${origin.lat};${destination.lng},${destination.lat}`;
  const params = new URLSearchParams({
    access_token: MAPBOX_TOKEN,
    geometries: "geojson",
    overview: "full",
  });
  const url = `https://api.mapbox.com/directions/v5/mapbox/driving-traffic/${coords}?${params}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("directions failed");
  const data = await res.json();
  const route = data.routes?.[0];
  if (!route) throw new Error("no route");
  return {
    geojson: { type: "Feature", geometry: route.geometry, properties: {} },
    distanceMiles: route.distance / 1609.34,
    etaMin: route.duration / 60,
  };
}
