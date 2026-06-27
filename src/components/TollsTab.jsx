import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import { api } from "../lib/api.js";
import { MAPBOX_TOKEN } from "../lib/mapbox.js";

mapboxgl.accessToken = MAPBOX_TOKEN;

function slugify(s) {
  return String(s || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
}

function TollsMap({ tolls, selectedId, onSelect, onPinDrop }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const onPinDropRef = useRef(onPinDrop);
  const onSelectRef = useRef(onSelect);

  useEffect(() => { onPinDropRef.current = onPinDrop; }, [onPinDrop]);
  useEffect(() => { onSelectRef.current = onSelect; }, [onSelect]);

  useEffect(() => {
    if (mapRef.current) return;
    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: "mapbox://styles/mapbox/streets-v12",
      center: [-74.17, 40.73],
      zoom: 9,
    });
    mapRef.current = map;
    map.on("click", (e) => {
      if (onPinDropRef.current) onPinDropRef.current({ lat: e.lngLat.lat, lng: e.lngLat.lng });
    });
    return () => { map.remove(); mapRef.current = null; };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const canvas = map.getCanvas();
    canvas.style.cursor = selectedId ? "crosshair" : "";
  }, [selectedId]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    (tolls || []).forEach((toll) => {
      const isSelected = toll.id === selectedId;
      const color = isSelected ? "#f59e0b" : "#0ea5e9";
      (toll.anchors || []).forEach((a, idx) => {
        if (typeof a?.lat !== "number" || typeof a?.lng !== "number") return;
        const marker = new mapboxgl.Marker({ color })
          .setLngLat([a.lng, a.lat])
          .setPopup(new mapboxgl.Popup({ offset: 24 }).setText(`${toll.label || toll.id} · $${Number(toll.flatFee || 0).toFixed(2)} (anchor ${idx + 1})`))
          .addTo(map);
        marker.getElement().style.cursor = "pointer";
        marker.getElement().addEventListener("click", (ev) => {
          ev.stopPropagation();
          if (onSelectRef.current) onSelectRef.current(toll.id);
        });
        markersRef.current.push(marker);
      });
    });
  }, [tolls, selectedId]);

  return (
    <div className="relative w-full h-72 sm:h-80">
      <div ref={containerRef} className="w-full h-full rounded-xl overflow-hidden border" />
      {selectedId && (
        <div className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 bg-black/70 text-white text-xs px-3 py-1 rounded-full">
          Tap the map to add an anchor to the selected toll
        </div>
      )}
    </div>
  );
}

export default function TollsTab({ config, reload }) {
  const [draft, setDraft] = useState(() => JSON.parse(JSON.stringify(config?.tollRoads || [])));
  const [selectedId, setSelectedId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    setDraft(JSON.parse(JSON.stringify(config?.tollRoads || [])));
  }, [config]);

  function updateField(idx, field, value) {
    setDraft((d) => d.map((t, i) => (i === idx ? { ...t, [field]: value } : t)));
  }
  function updateAnchor(idx, j, field, value) {
    setDraft((d) => d.map((t, i) => {
      if (i !== idx) return t;
      return { ...t, anchors: t.anchors.map((a, k) => (k === j ? { ...a, [field]: value } : a)) };
    }));
  }
  function addAnchor(idx) {
    setDraft((d) => d.map((t, i) => (i === idx ? { ...t, anchors: [...(t.anchors || []), { lat: 0, lng: 0 }] } : t)));
  }
  function removeAnchor(idx, j) {
    setDraft((d) => d.map((t, i) => {
      if (i !== idx) return t;
      return { ...t, anchors: t.anchors.filter((_, k) => k !== j) };
    }));
  }
  function addToll() {
    const newId = `toll_${Date.now()}`;
    setDraft((d) => [...d, {
      id: newId,
      label: "New Toll",
      flatFee: 0,
      directionAware: false,
      radiusKm: 0.5,
      anchors: [],
    }]);
    setSelectedId(newId);
  }
  function removeToll(idx) {
    const removed = draft[idx];
    if (!confirm(`Delete "${removed?.label || removed?.id}"?`)) return;
    setDraft((d) => d.filter((_, i) => i !== idx));
    if (selectedId === removed?.id) setSelectedId(null);
  }

  function handleMapPin({ lat, lng }) {
    if (!selectedId) return;
    setDraft((d) => d.map((t) => {
      if (t.id !== selectedId) return t;
      return { ...t, anchors: [...(t.anchors || []), { lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)) }] };
    }));
  }

  async function handleSave() {
    setSaving(true);
    setMsg("");
    try {
      // Normalize: trim ids, ensure unique non-empty ids before sending.
      const normalized = draft.map((t) => ({
        ...t,
        id: (t.id || "").trim() || slugify(t.label) || `toll_${Math.random().toString(36).slice(2, 8)}`,
        label: (t.label || "").trim(),
        flatFee: Number(t.flatFee) || 0,
        radiusKm: Number(t.radiusKm) || 0,
        directionAware: !!t.directionAware,
        anchors: (t.anchors || []).map((a) => ({ lat: Number(a.lat), lng: Number(a.lng) })),
      }));
      await api.admin.updateConfig({ tollRoads: normalized });
      setMsg("Saved.");
      await reload();
    } catch (e) {
      setMsg(e.message);
    } finally {
      setSaving(false);
    }
  }

  if (!config) return <p className="text-slate-400 text-sm">Loading config…</p>;

  return (
    <div className="space-y-4">
      <div className="bg-white border rounded-xl p-4 space-y-3">
        <div>
          <h4 className="font-semibold">Toll Locations</h4>
          <p className="text-xs text-slate-500 mt-0.5">
            Each toll is detected by checking whether any point on the trip's Mapbox route falls within
            <code className="mx-1 px-1 bg-slate-100 rounded">radiusKm</code> of any anchor.
            Direction-aware tolls are skipped when the trip's origin is east of the Hudson (lng ≥ −74.0).
            Select a toll below to highlight its anchors on the map; clicking the map adds an anchor to it.
          </p>
        </div>

        <TollsMap
          tolls={draft}
          selectedId={selectedId}
          onSelect={(id) => setSelectedId((cur) => (cur === id ? null : id))}
          onPinDrop={handleMapPin}
        />

        <div className="space-y-3">
          {draft.length === 0 && (
            <p className="text-slate-400 text-sm">No tolls configured.</p>
          )}
          {draft.map((t, i) => {
            const isSelected = t.id === selectedId;
            return (
              <div
                key={i}
                className={`border rounded-lg p-3 space-y-2 ${isSelected ? "ring-2 ring-amber-400 border-amber-300" : ""}`}
              >
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <button
                    type="button"
                    className="text-sm font-medium underline"
                    onClick={() => setSelectedId((cur) => (cur === t.id ? null : t.id))}
                  >
                    {isSelected ? "Deselect" : "Select on map"}
                  </button>
                  <button onClick={() => removeToll(i)} className="text-xs text-red-600 underline">Remove toll</button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <label className="flex flex-col text-xs">
                    <span className="text-slate-500">ID (slug)</span>
                    <input
                      className="border rounded px-2 py-1 text-sm font-mono"
                      value={t.id}
                      onChange={(e) => updateField(i, "id", e.target.value)}
                    />
                  </label>
                  <label className="flex flex-col text-xs">
                    <span className="text-slate-500">Label</span>
                    <input
                      className="border rounded px-2 py-1 text-sm"
                      value={t.label}
                      onChange={(e) => updateField(i, "label", e.target.value)}
                    />
                  </label>
                  <label className="flex flex-col text-xs">
                    <span className="text-slate-500">Flat fee ($)</span>
                    <input
                      type="number" min="0" step="0.01"
                      className="border rounded px-2 py-1 text-sm"
                      value={t.flatFee}
                      onChange={(e) => updateField(i, "flatFee", Number(e.target.value))}
                    />
                  </label>
                  <label className="flex flex-col text-xs">
                    <span className="text-slate-500">Detection radius (km)</span>
                    <input
                      type="number" min="0.05" step="0.05"
                      className="border rounded px-2 py-1 text-sm"
                      value={t.radiusKm}
                      onChange={(e) => updateField(i, "radiusKm", Number(e.target.value))}
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs md:col-span-2">
                    <input
                      type="checkbox"
                      checked={!!t.directionAware}
                      onChange={(e) => updateField(i, "directionAware", e.target.checked)}
                    />
                    <span className="text-slate-700">
                      Direction-aware — only charge when origin is west of the Hudson (NJ-bound tunnels/bridges)
                    </span>
                  </label>
                </div>

                <div>
                  <p className="text-xs text-slate-500 mb-1">Anchors (lat/lng pairs)</p>
                  <div className="overflow-x-auto -mx-3 px-3">
                    <table className="w-full text-sm min-w-[22rem]">
                      <thead>
                        <tr className="text-xs text-slate-500 text-left">
                          <th className="py-1 pr-2 font-medium">Lat</th>
                          <th className="py-1 pr-2 font-medium">Lng</th>
                          <th className="py-1"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {(t.anchors || []).map((a, j) => (
                          <tr key={j} className="border-t">
                            <td className="py-1 pr-2">
                              <input
                                type="number" step="0.00001"
                                className="border rounded px-2 py-1 w-28"
                                value={a.lat}
                                onChange={(e) => updateAnchor(i, j, "lat", Number(e.target.value))}
                              />
                            </td>
                            <td className="py-1 pr-2">
                              <input
                                type="number" step="0.00001"
                                className="border rounded px-2 py-1 w-28"
                                value={a.lng}
                                onChange={(e) => updateAnchor(i, j, "lng", Number(e.target.value))}
                              />
                            </td>
                            <td className="py-1 text-right">
                              <button
                                onClick={() => removeAnchor(i, j)}
                                className="text-xs text-red-600 underline"
                              >
                                Remove
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <button onClick={() => addAnchor(i)} className="mt-1 text-xs underline">+ Add anchor row</button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between">
          <button onClick={addToll} className="text-sm underline">+ Add toll</button>
          <div className="flex items-center gap-3">
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-3 py-1.5 bg-amber-500 text-white text-sm rounded-lg font-medium disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
            {msg && <p className={`text-xs ${msg === "Saved." ? "text-green-600" : "text-red-600"}`}>{msg}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
