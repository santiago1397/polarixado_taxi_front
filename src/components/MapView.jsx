import { useEffect, useRef } from "react";
import mapboxgl from "mapbox-gl";
import { MAPBOX_TOKEN, reverseGeocode } from "../lib/mapbox.js";

mapboxgl.accessToken = MAPBOX_TOKEN;

export default function MapView({ origin, destination, routeGeoJSON, pinMode, onPinDrop }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const originMarker = useRef(null);
  const destMarker = useRef(null);

  useEffect(() => {
    if (mapRef.current) return;
    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: "mapbox://styles/mapbox/streets-v12",
      center: [-74.17, 40.73], // NJ/NY area
      zoom: 9,
    });
    mapRef.current = map;

    map.on("load", () => {
      map.addSource("route", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addLayer({
        id: "route-line",
        type: "line",
        source: "route",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": "#f59e0b", "line-width": 5 },
      });
    });

    return () => { map.remove(); mapRef.current = null; };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const canvas = map.getCanvas();
    canvas.style.cursor = pinMode ? "crosshair" : "";
    const handler = async (e) => {
      if (!onPinDrop || !pinMode) return;
      const { lng, lat } = e.lngLat;
      const rev = await reverseGeocode(lng, lat);
      onPinDrop(pinMode, rev || { address: `${lat.toFixed(5)}, ${lng.toFixed(5)}`, lng, lat });
    };
    map.on("click", handler);
    return () => { map.off("click", handler); canvas.style.cursor = ""; };
  }, [pinMode, onPinDrop]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    function setMarker(ref, point, color) {
      if (ref.current) { ref.current.remove(); ref.current = null; }
      if (point) {
        ref.current = new mapboxgl.Marker({ color }).setLngLat([point.lng, point.lat]).addTo(map);
      }
    }
    setMarker(originMarker, origin, "#16a34a");
    setMarker(destMarker, destination, "#dc2626");

    if (origin && destination) {
      const bounds = new mapboxgl.LngLatBounds()
        .extend([origin.lng, origin.lat])
        .extend([destination.lng, destination.lat]);
      map.fitBounds(bounds, { padding: 80, maxZoom: 14 });
    } else if (origin) {
      map.flyTo({ center: [origin.lng, origin.lat], zoom: 12 });
    } else if (destination) {
      map.flyTo({ center: [destination.lng, destination.lat], zoom: 12 });
    }
  }, [origin, destination]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const apply = () => {
      const src = map.getSource("route");
      if (!src) return;
      src.setData(routeGeoJSON ? { type: "FeatureCollection", features: [routeGeoJSON] } : { type: "FeatureCollection", features: [] });
    };
    if (map.isStyleLoaded()) apply();
    else map.once("load", apply);
  }, [routeGeoJSON]);

  return (
    <div className="relative w-full h-full min-h-[360px]">
      <div ref={containerRef} className="w-full h-full min-h-[360px] rounded-xl overflow-hidden" />
      {pinMode && (
        <>
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full"
            style={{ marginTop: 2 }}
          >
            <svg width="32" height="40" viewBox="0 0 32 40">
              <path
                d="M16 0C7.16 0 0 7.16 0 16c0 11 16 24 16 24s16-13 16-24C32 7.16 24.84 0 16 0z"
                fill={pinMode === "origin" ? "#16a34a" : "#dc2626"}
                stroke="#fff"
                strokeWidth="2"
              />
              <circle cx="16" cy="16" r="5" fill="#fff" />
            </svg>
          </div>
          <div className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 bg-black/70 text-white text-xs px-3 py-1 rounded-full">
            Tap the map to set {pinMode === "origin" ? "pickup" : "drop-off"}
          </div>
        </>
      )}
    </div>
  );
}
