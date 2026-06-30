import { useEffect, useRef, useState } from "react";
import { geocodeSearch, reverseGeocode } from "../lib/mapbox.js";
import { getPopularPlaces } from "../lib/popularPlaces.js";

const NEWARK_CENTER = { lat: 40.7357, lng: -74.1724 };
const RADIUS_KM = 15;

function isWithinRadius(lat, lng) {
  const dLat = (lat - NEWARK_CENTER.lat) * 111;
  const dLng = (lng - NEWARK_CENTER.lng) * 111 * Math.cos(NEWARK_CENTER.lat * Math.PI / 180);
  return Math.sqrt(dLat * dLat + dLng * dLng) <= RADIUS_KM;
}

function isInNewJersey(addr) {
  if (!addr) return false;
  return /,\s*NJ\b/i.test(addr) || /\bNew Jersey\b/i.test(addr);
}

function isInNewYork(addr) {
  if (!addr) return false;
  if (isInNewJersey(addr)) return false;
  const nyPatterns = [
    /,\s*NY\b/i, /\bNYC\b/i, /\bBrooklyn\b/i, /\bQueens\b/i,
    /\bBronx\b/i, /\bManhattan\b/i, /\bStaten Island\b/i, /\bNew York City\b/i,
    /\bNY\s+\d{5}/i
  ];
  return nyPatterns.some(p => p.test(addr));
}

function validateLocation(point) {
  if (!point?.address || !point?.lat || !point?.lng) return "Invalid location";
  if (isInNewYork(point.address)) return "Pickup cannot be in New York";
  if (!isWithinRadius(point.lat, point.lng)) return `Pickup must be within ${RADIUS_KM} km of Newark, NJ`;
  return null;
}

export default function LocationSheet({ which, value, onChange, onClose, onRequestPin }) {
  const [q, setQ] = useState(value?.address || "");
  const [results, setResults] = useState([]);
  const [loadingLoc, setLoadingLoc] = useState(false);
  const [error, setError] = useState("");
  const timer = useRef(null);
  const sheetRef = useRef(null);

  const isOrigin = which === "origin";

  useEffect(() => {
    setQ(value?.address || "");
  }, [value?.address]);

  useEffect(() => {
    const handleKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  function handleInput(v) {
    setQ(v);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const r = await geocodeSearch(v);
      setResults(r);
    }, 250);
  }

  function pick(r) {
    if (isOrigin) {
      const validationError = validateLocation(r);
      if (validationError) {
        setError(validationError);
        return;
      }
    }
    onChange(r);
    onClose();
  }

  async function handleShareLocation() {
    if (!navigator.geolocation) return;
    setLoadingLoc(true);
    setError("");
    try {
      const pos = await new Promise((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000 })
      );
      const { longitude, latitude } = pos.coords;
      const rev = await reverseGeocode(longitude, latitude);
      const point = rev || { address: `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`, lng: longitude, lat: latitude };
      if (isOrigin) {
        const validationError = validateLocation(point);
        if (validationError) {
          setError(validationError);
          setLoadingLoc(false);
          return;
        }
      }
      onChange(point);
      onClose();
    } catch {
      // silently fail
    } finally {
      setLoadingLoc(false);
    }
  }

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-40" onClick={onClose} />
      <div
        ref={sheetRef}
        className="fixed bottom-0 left-0 right-0 bg-white rounded-t-2xl z-50 p-4 max-h-[85vh] overflow-auto animate-slide-up"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-base">
            {isOrigin ? "Pickup location" : "Dropoff location"}
          </h2>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200">✕</button>
        </div>

        <input
          autoFocus
          className="w-full border rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-amber-400 mb-2"
          placeholder="Search address..."
          value={q}
          onChange={(e) => { handleInput(e.target.value); setError(""); }}
        />

        {error && (
          <div className="text-red-600 text-sm mb-2">{error}</div>
        )}

        {!q && results.length === 0 && (
          <div className="mb-3">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2 px-1">
              Popular {isOrigin ? "pickups" : "destinations"}
            </p>
            <div className="flex flex-wrap gap-2">
              {getPopularPlaces({ pickupOnly: isOrigin }).map((p) => (
                <button
                  key={p.id}
                  onClick={() => pick(p)}
                  className="flex items-center gap-1.5 border border-slate-200 bg-white hover:bg-amber-50 hover:border-amber-300 rounded-full px-3 py-2 text-sm font-medium text-slate-700 transition-colors"
                >
                  <span>{p.icon}</span>
                  <span>{p.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {results.length > 0 && (
          <ul className="mb-3 divide-y">
            {results.map((r) => (
              <li
                key={r.id}
                onClick={() => pick(r)}
                className="px-4 py-3 hover:bg-amber-50 cursor-pointer text-sm"
              >
                {r.address}
              </li>
            ))}
          </ul>
        )}

        <div className="flex gap-2">
          <button
            onClick={handleShareLocation}
            disabled={loadingLoc}
            className="flex-1 flex items-center justify-center gap-2 border rounded-xl py-3 text-sm font-medium hover:bg-slate-50 transition-colors"
          >
            📱 {loadingLoc ? "Locating..." : "Share location"}
          </button>
          <button
            onClick={() => { onRequestPin(which); onClose(); }}
            className="flex-1 flex items-center justify-center gap-2 border rounded-xl py-3 text-sm font-medium hover:bg-slate-50 transition-colors"
          >
            📍 Pin on map
          </button>
        </div>
      </div>
    </>
  );
}