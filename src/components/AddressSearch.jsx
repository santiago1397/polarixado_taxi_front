import { useEffect, useRef, useState } from "react";
import { geocodeSearch } from "../lib/mapbox.js";

export default function AddressSearch({ label, value, onChange, placeholder }) {
  const [q, setQ] = useState(value?.address || "");
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const timer = useRef(null);

  useEffect(() => {
    setQ(value?.address || "");
  }, [value?.address]);

  function handleInput(v) {
    setQ(v);
    setOpen(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const r = await geocodeSearch(v);
      setResults(r);
    }, 250);
  }

  function pick(r) {
    onChange({ address: r.address, lng: r.lng, lat: r.lat });
    setQ(r.address);
    setOpen(false);
  }

  return (
    <div className="relative">
      <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
      <input
        className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-400"
        placeholder={placeholder}
        value={q}
        onFocus={() => setOpen(true)}
        onChange={(e) => handleInput(e.target.value)}
      />
      {open && results.length > 0 && (
        <ul className="absolute z-10 bg-white border rounded-lg mt-1 w-full max-h-60 overflow-auto shadow">
          {results.map((r) => (
            <li
              key={r.id}
              onClick={() => pick(r)}
              className="px-3 py-2 hover:bg-amber-50 cursor-pointer text-sm"
            >
              {r.address}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
