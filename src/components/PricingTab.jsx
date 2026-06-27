import { useState } from "react";
import { api } from "../lib/api.js";
import { TIER_ORDER } from "../lib/fare.js";
import { VehicleIcon } from "../lib/tierIcons.jsx";

function useSectionState(initial) {
  const [draft, setDraft] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  return { draft, setDraft, saving, setSaving, msg, setMsg };
}

async function savePatch(patch, setSaving, setMsg, reload) {
  setSaving(true);
  setMsg("");
  try {
    await api.admin.updateConfig(patch);
    setMsg("Saved.");
    await reload();
  } catch (e) {
    setMsg(e.message);
  } finally {
    setSaving(false);
  }
}

function SaveButton({ saving, msg, onClick }) {
  return (
    <div className="flex items-center gap-3">
      <button
        onClick={onClick}
        disabled={saving}
        className="px-3 py-1.5 bg-amber-500 text-white text-sm rounded-lg font-medium disabled:opacity-50"
      >
        {saving ? "Saving..." : "Save Changes"}
      </button>
      {msg && <p className={`text-xs ${msg === "Saved." ? "text-green-600" : "text-red-600"}`}>{msg}</p>}
    </div>
  );
}

function Section({ title, description, children }) {
  return (
    <div className="bg-white border rounded-xl p-4 space-y-3">
      <div>
        <h4 className="font-semibold">{title}</h4>
        {description && <p className="text-xs text-slate-500 mt-0.5">{description}</p>}
      </div>
      {children}
    </div>
  );
}

// ---------- Tiers and bands ----------

function TierBandsSection({ config, reload }) {
  const { draft, setDraft, saving, msg } = useSectionState(
    JSON.parse(JSON.stringify(config.vehicleTiers || {}))
  );

  function updateBand(tierKey, bandIdx, field, value) {
    setDraft((d) => {
      const next = { ...d };
      const tier = { ...next[tierKey] };
      const bands = tier.bands.map((b, i) => (i === bandIdx ? { ...b, [field]: value } : b));
      tier.bands = bands;
      next[tierKey] = tier;
      return next;
    });
  }

  function addBand(tierKey) {
    setDraft((d) => {
      const next = { ...d };
      const tier = { ...next[tierKey] };
      const last = tier.bands[tier.bands.length - 1];
      const newBand = { maxMiles: (last?.maxMiles ?? 0) + 10, base: last?.base ?? 0, perMile: last?.perMile ?? 0 };
      tier.bands = [...tier.bands.slice(0, -1), newBand, { maxMiles: null, base: 0, perMile: last?.perMile ?? 0 }];
      next[tierKey] = tier;
      return next;
    });
  }

  function removeBand(tierKey, bandIdx) {
    setDraft((d) => {
      const next = { ...d };
      const tier = { ...next[tierKey] };
      if (tier.bands.length <= 2) return d; // need at least 1 regular + 1 open
      tier.bands = tier.bands.filter((_, i) => i !== bandIdx);
      next[tierKey] = tier;
      return next;
    });
  }

  return (
    <Section
      title="Tiers & Distance Bands"
      description="Each tier has a list of distance bands. The last band must have no upper limit (∞) and acts as the catch-all. The lookup finds the first band whose maxMiles is null or distance ≤ maxMiles."
    >
      <div className="space-y-3">
        {TIER_ORDER.filter((k) => draft[k]).map((tierKey) => {
          const tier = draft[tierKey];
          return (
            <div key={tierKey} className="border rounded-lg p-3">
              <div className="flex items-center gap-2 mb-2">
                <VehicleIcon tierKey={tierKey} className="w-4 h-4 text-slate-700" />
                <span className="font-medium text-sm">{tier.label}</span>
                <span className="text-xs text-slate-400">{tierKey}</span>
              </div>
              <div className="overflow-x-auto -mx-3 px-3">
              <table className="w-full text-sm min-w-[24rem]">
                <thead>
                  <tr className="text-xs text-slate-500 text-left">
                    <th className="py-1 pr-2 font-medium">Max miles</th>
                    <th className="py-1 pr-2 font-medium">Base ($)</th>
                    <th className="py-1 pr-2 font-medium">Per mile ($)</th>
                    <th className="py-1"></th>
                  </tr>
                </thead>
                <tbody>
                  {tier.bands.map((b, i) => {
                    const isOpen = i === tier.bands.length - 1;
                    return (
                      <tr key={i} className="border-t">
                        <td className="py-1 pr-2">
                          {isOpen
                            ? <span className="text-slate-500">∞ (no limit)</span>
                            : <input type="number" min="0" step="0.1" className="border rounded px-2 py-1 w-24"
                                value={b.maxMiles}
                                onChange={(e) => updateBand(tierKey, i, "maxMiles", Number(e.target.value))} />}
                        </td>
                        <td className="py-1 pr-2">
                          <input type="number" step="0.01" min="0" className="border rounded px-2 py-1 w-24"
                            value={b.base}
                            onChange={(e) => updateBand(tierKey, i, "base", Number(e.target.value))} />
                        </td>
                        <td className="py-1 pr-2">
                          <input type="number" step="0.01" min="0" className="border rounded px-2 py-1 w-24"
                            value={b.perMile}
                            onChange={(e) => updateBand(tierKey, i, "perMile", Number(e.target.value))} />
                        </td>
                        <td className="py-1 text-right">
                          {!isOpen && (
                            <button onClick={() => removeBand(tierKey, i)} className="text-xs text-red-600 underline">Remove</button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              </div>
              <button onClick={() => addBand(tierKey)} className="mt-2 text-xs underline">+ Add band</button>
            </div>
          );
        })}
      </div>
      <SaveButton
        saving={saving}
        msg={msg}
        onClick={() => savePatch({ vehicleTiers: draft }, setSaving, setMsg, reload)}
      />
    </Section>
  );
}

// ---------- Named places (airports) ----------

function NamedPlacesSection({ config, reload }) {
  const { draft, setDraft, saving, msg } = useSectionState(
    JSON.parse(JSON.stringify(config.namedPlaces || []))
  );

  function updateField(idx, field, value) {
    setDraft((d) => d.map((p, i) => (i === idx ? { ...p, [field]: value } : p)));
  }
  function updateNested(idx, field, value) {
    setDraft((d) => d.map((p, i) => (i === idx ? { ...p, center: { ...p.center, [field]: value } } : p)));
  }
  function updatePatterns(idx, value) {
    setDraft((d) => d.map((p, i) => (i === idx ? { ...p, matchAddresses: value.split("\n").map((s) => s.trim()).filter(Boolean) } : p)));
  }
  function addPlace() {
    setDraft((d) => [...d, {
      id: "", label: "",
      center: { lat: 0, lng: 0 }, radiusKm: 1.5,
      matchAddresses: [], surchargeBands: [{ minMiles: 0, maxMiles: 30, amount: 5 }],
    }]);
  }
  function removePlace(idx) {
    setDraft((d) => d.filter((_, i) => i !== idx));
  }
  function addSurchargeBand(idx) {
    setDraft((d) => d.map((p, i) => i === idx ? { ...p, surchargeBands: [...p.surchargeBands, { minMiles: 0, maxMiles: 0, amount: 0 }] } : p));
  }
  function updateSurchargeBand(idx, j, field, value) {
    setDraft((d) => d.map((p, i) => {
      if (i !== idx) return p;
      return { ...p, surchargeBands: p.surchargeBands.map((b, k) => k === j ? { ...b, [field]: value } : b) };
    }));
  }
  function removeSurchargeBand(idx, j) {
    setDraft((d) => d.map((p, i) => {
      if (i !== idx) return p;
      return { ...p, surchargeBands: p.surchargeBands.filter((_, k) => k !== j) };
    }));
  }

  return (
    <Section
      title="Airports & Named Places"
      description="Locations (airports, venues) that trigger a surcharge when the trip drops off there. Detection uses lat/lng radius OR address regex match."
    >
      <div className="space-y-3">
        {draft.map((p, i) => (
          <div key={i} className="border rounded-lg p-3 space-y-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              <label className="flex flex-col text-xs">
                <span className="text-slate-500">ID (e.g. EWR)</span>
                <input className="border rounded px-2 py-1 text-sm" value={p.id} onChange={(e) => updateField(i, "id", e.target.value)} />
              </label>
              <label className="flex flex-col text-xs">
                <span className="text-slate-500">Label</span>
                <input className="border rounded px-2 py-1 text-sm" value={p.label} onChange={(e) => updateField(i, "label", e.target.value)} />
              </label>
              <label className="flex flex-col text-xs">
                <span className="text-slate-500">Center lat</span>
                <input type="number" step="0.0001" className="border rounded px-2 py-1 text-sm" value={p.center.lat} onChange={(e) => updateNested(i, "lat", Number(e.target.value))} />
              </label>
              <label className="flex flex-col text-xs">
                <span className="text-slate-500">Center lng</span>
                <input type="number" step="0.0001" className="border rounded px-2 py-1 text-sm" value={p.center.lng} onChange={(e) => updateNested(i, "lng", Number(e.target.value))} />
              </label>
              <label className="flex flex-col text-xs">
                <span className="text-slate-500">Radius (km)</span>
                <input type="number" step="0.1" min="0" className="border rounded px-2 py-1 text-sm" value={p.radiusKm} onChange={(e) => updateField(i, "radiusKm", Number(e.target.value))} />
              </label>
            </div>
            <label className="flex flex-col text-xs">
              <span className="text-slate-500">Address regex patterns (one per line, case-insensitive)</span>
              <textarea
                rows={2}
                className="border rounded px-2 py-1 text-sm font-mono"
                value={(p.matchAddresses || []).join("\n")}
                onChange={(e) => updatePatterns(i, e.target.value)}
                placeholder="newark liberty int(ernational)? airport"
              />
            </label>
            <div>
              <p className="text-xs text-slate-500 mb-1">Surcharge bands (based on total trip distance)</p>
              <div className="overflow-x-auto -mx-3 px-3">
              <table className="w-full text-sm min-w-[22rem]">
                <thead>
                  <tr className="text-xs text-slate-500 text-left">
                    <th className="py-1 pr-2 font-medium">Min mi</th>
                    <th className="py-1 pr-2 font-medium">Max mi</th>
                    <th className="py-1 pr-2 font-medium">Amount ($)</th>
                    <th className="py-1"></th>
                  </tr>
                </thead>
                <tbody>
                  {p.surchargeBands.map((b, j) => (
                    <tr key={j} className="border-t">
                      <td className="py-1 pr-2"><input type="number" step="0.1" min="0" className="border rounded px-2 py-1 w-20" value={b.minMiles ?? 0} onChange={(e) => updateSurchargeBand(i, j, "minMiles", Number(e.target.value))} /></td>
                      <td className="py-1 pr-2"><input type="number" step="0.1" min="0" className="border rounded px-2 py-1 w-20" value={b.maxMiles ?? 0} onChange={(e) => updateSurchargeBand(i, j, "maxMiles", Number(e.target.value))} /></td>
                      <td className="py-1 pr-2"><input type="number" step="0.01" min="0" className="border rounded px-2 py-1 w-20" value={b.amount} onChange={(e) => updateSurchargeBand(i, j, "amount", Number(e.target.value))} /></td>
                      <td className="py-1 text-right"><button onClick={() => removeSurchargeBand(i, j)} className="text-xs text-red-600 underline">Remove</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
              <button onClick={() => addSurchargeBand(i)} className="mt-1 text-xs underline">+ Add band</button>
            </div>
            <div className="text-right">
              <button onClick={() => removePlace(i)} className="text-xs text-red-600 underline">Remove place</button>
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <button onClick={addPlace} className="text-sm underline">+ Add place</button>
        <SaveButton
          saving={saving}
          msg={msg}
          onClick={() => savePatch({ namedPlaces: draft }, setSaving, setMsg, reload)}
        />
      </div>
    </Section>
  );
}

// ---------- Zones ----------

function ZonesSection({ config, reload }) {
  const { draft, setDraft, saving, msg } = useSectionState(
    JSON.parse(JSON.stringify(config.zones || []))
  );

  function updateField(idx, field, value) {
    setDraft((d) => d.map((z, i) => (i === idx ? { ...z, [field]: value } : z)));
  }
  function addZone() {
    setDraft((d) => [...d, { id: "", label: "", originState: "NJ", destinationState: "*" }]);
  }
  function removeZone(idx) {
    setDraft((d) => d.filter((_, i) => i !== idx));
  }

  return (
    <Section
      title="Zones"
      description="Origin/destination pairs. Each trip is matched to a zone by state code (extracted from the geocoded address). The first zone with matching origin+destination wins; otherwise the wildcard '*' for the same origin. Currently all zones use the per-tier band rates — zone-specific overrides come later."
    >
      <div className="space-y-3">
        {draft.map((z, i) => (
          <div key={i} className="border rounded-lg p-3 grid grid-cols-1 md:grid-cols-4 gap-2 items-end">
            <label className="flex flex-col text-xs">
              <span className="text-slate-500">ID</span>
              <input className="border rounded px-2 py-1 text-sm" value={z.id} onChange={(e) => updateField(i, "id", e.target.value)} />
            </label>
            <label className="flex flex-col text-xs">
              <span className="text-slate-500">Label</span>
              <input className="border rounded px-2 py-1 text-sm" value={z.label} onChange={(e) => updateField(i, "label", e.target.value)} />
            </label>
            <label className="flex flex-col text-xs">
              <span className="text-slate-500">Origin state (2-letter)</span>
              <input maxLength={2} className="border rounded px-2 py-1 text-sm uppercase" value={z.originState} onChange={(e) => updateField(i, "originState", e.target.value.toUpperCase())} />
            </label>
            <label className="flex flex-col text-xs">
              <span className="text-slate-500">Dest state (2-letter or *)</span>
              <input maxLength={2} className="border rounded px-2 py-1 text-sm uppercase" value={z.destinationState} onChange={(e) => updateField(i, "destinationState", e.target.value.toUpperCase())} />
            </label>
            <div className="md:col-span-4 text-right">
              <button onClick={() => removeZone(i)} className="text-xs text-red-600 underline">Remove zone</button>
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <button onClick={addZone} className="text-sm underline">+ Add zone</button>
        <SaveButton
          saving={saving}
          msg={msg}
          onClick={() => savePatch({ zones: draft }, setSaving, setMsg, reload)}
        />
      </div>
    </Section>
  );
}

// ---------- Time-of-day windows ----------

function TimeOfDaySection({ config, reload }) {
  const { draft, setDraft, saving, msg } = useSectionState(
    JSON.parse(JSON.stringify(config.timeOfDaySurcharge || []))
  );

  function updateField(idx, field, value) {
    setDraft((d) => d.map((w, i) => (i === idx ? { ...w, [field]: value } : w)));
  }
  function addWindow() {
    setDraft((d) => [...d, { id: "", label: "", startHour: 0, endHour: 9, amount: 5 }]);
  }
  function removeWindow(idx) {
    setDraft((d) => d.filter((_, i) => i !== idx));
  }

  return (
    <Section
      title="Time-of-day Surcharge Windows"
      description="Each window is [startHour, endHour) in America/New_York. startHour is inclusive, endHour exclusive. The pickup time is evaluated in ET (using scheduledAt for SCHEDULED trips, createdAt for ASAP)."
    >
      <div className="space-y-3">
        {draft.map((w, i) => (
          <div key={i} className="border rounded-lg p-3 grid grid-cols-1 md:grid-cols-5 gap-2 items-end">
            <label className="flex flex-col text-xs">
              <span className="text-slate-500">ID</span>
              <input className="border rounded px-2 py-1 text-sm" value={w.id} onChange={(e) => updateField(i, "id", e.target.value)} />
            </label>
            <label className="flex flex-col text-xs">
              <span className="text-slate-500">Label</span>
              <input className="border rounded px-2 py-1 text-sm" value={w.label} onChange={(e) => updateField(i, "label", e.target.value)} />
            </label>
            <label className="flex flex-col text-xs">
              <span className="text-slate-500">Start hour (0–23, ET)</span>
              <input type="number" min="0" max="23" className="border rounded px-2 py-1 text-sm" value={w.startHour} onChange={(e) => updateField(i, "startHour", Number(e.target.value))} />
            </label>
            <label className="flex flex-col text-xs">
              <span className="text-slate-500">End hour (0–24, ET)</span>
              <input type="number" min="1" max="24" className="border rounded px-2 py-1 text-sm" value={w.endHour} onChange={(e) => updateField(i, "endHour", Number(e.target.value))} />
            </label>
            <label className="flex flex-col text-xs">
              <span className="text-slate-500">Amount ($)</span>
              <input type="number" min="0" step="0.01" className="border rounded px-2 py-1 text-sm" value={w.amount} onChange={(e) => updateField(i, "amount", Number(e.target.value))} />
            </label>
            <div className="md:col-span-5 text-right">
              <button onClick={() => removeWindow(i)} className="text-xs text-red-600 underline">Remove window</button>
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <button onClick={addWindow} className="text-sm underline">+ Add window</button>
        <SaveButton
          saving={saving}
          msg={msg}
          onClick={() => savePatch({ timeOfDaySurcharge: draft }, setSaving, setMsg, reload)}
        />
      </div>
    </Section>
  );
}

// ---------- Crossing rules (NJ→NY multiplier) ----------

function CrossingRulesSection({ config, reload }) {
  const { draft, setDraft, saving, setSaving, msg, setMsg } = useSectionState(
    JSON.parse(JSON.stringify(config.crossingRules || []))
  );

  function updateField(idx, field, value) {
    setDraft((d) => d.map((r, i) => (i === idx ? { ...r, [field]: value } : r)));
  }
  function toggleAppliesTo(idx, token) {
    setDraft((d) => d.map((r, i) => {
      if (i !== idx) return r;
      const set = new Set(Array.isArray(r.appliesTo) ? r.appliesTo : []);
      if (set.has(token)) set.delete(token); else set.add(token);
      return { ...r, appliesTo: Array.from(set) };
    }));
  }

  return (
    <Section
      title="Crossing Rules"
      description="Multiplies selected fare components when a trip crosses between states. NJ→NY is detected by longitude (origin west of -74.0, destination east). Tolls, EWR, and time-of-day surcharges are added on top at face value."
    >
      <div className="space-y-3">
        {draft.length === 0 && <p className="text-xs text-slate-400">No crossing rules configured.</p>}
        {draft.map((r, i) => (
          <div key={i} className="border rounded-lg p-3 grid grid-cols-1 md:grid-cols-4 gap-2 items-end">
            <label className="flex flex-col text-xs">
              <span className="text-slate-500">ID</span>
              <input
                disabled
                className="border rounded px-2 py-1 text-sm bg-slate-50 text-slate-500"
                value={r.id}
                readOnly
              />
            </label>
            <label className="flex flex-col text-xs">
              <span className="text-slate-500">Label</span>
              <input
                className="border rounded px-2 py-1 text-sm"
                value={r.label || ""}
                onChange={(e) => updateField(i, "label", e.target.value)}
              />
            </label>
            <label className="flex flex-col text-xs">
              <span className="text-slate-500">Multiplier (×)</span>
              <input
                type="number"
                min="1"
                step="0.05"
                className="border rounded px-2 py-1 text-sm"
                value={r.multiplier}
                onChange={(e) => updateField(i, "multiplier", Number(e.target.value))}
              />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!r.active}
                onChange={(e) => updateField(i, "active", e.target.checked)}
              />
              <span>{r.active ? "Active" : "Inactive"}</span>
            </label>
            <div className="md:col-span-4">
              <p className="text-xs text-slate-500 mb-1">Applies to</p>
              <div className="flex gap-3 text-sm">
                {["base", "perMile"].map((token) => (
                  <label key={token} className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={Array.isArray(r.appliesTo) && r.appliesTo.includes(token)}
                      onChange={() => toggleAppliesTo(i, token)}
                    />
                    <span>{token === "base" ? "Base fare" : "Per-mile total"}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-end">
        <SaveButton
          saving={saving}
          msg={msg}
          onClick={() => savePatch({ crossingRules: draft }, setSaving, setMsg, reload)}
        />
      </div>
    </Section>
  );
}

// ---------- Main ----------

export default function PricingTab({ config, reload }) {
  if (!config) return <p className="text-slate-400 text-sm">Loading config…</p>;
  return (
    <div className="space-y-4">
      <TierBandsSection config={config} reload={reload} />
      <NamedPlacesSection config={config} reload={reload} />
      <ZonesSection config={config} reload={reload} />
      <TimeOfDaySection config={config} reload={reload} />
      <CrossingRulesSection config={config} reload={reload} />
    </div>
  );
}
