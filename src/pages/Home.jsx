import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import MapView from "../components/MapView.jsx";
import LocationCard from "../components/LocationCard.jsx";
import LocationSheet from "../components/LocationSheet.jsx";
import ScheduleButton from "../components/ScheduleButton.jsx";
import VehicleCard from "../components/VehicleCard.jsx";
import { CustomerForm } from "../components/BookingForm.jsx";
import FareSummary from "../components/FareSummary.jsx";
import PaymentSelector from "../components/PaymentSelector.jsx";
import ZelleInstructions from "../components/ZelleInstructions.jsx";
import ConsentCallout, { CONSENT_TEXT_VERSION } from "../components/ConsentCallout.jsx";
import { fetchRoute } from "../lib/mapbox.js";
import { computeFare, TIER_ORDER } from "../lib/fare.js";
import { VehicleIcon } from "../lib/tierIcons.jsx";
import { api } from "../lib/api.js";

export default function Home() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [origin, setOrigin] = useState(null);
  const [destination, setDestination] = useState(null);
  const [route, setRoute] = useState(null);
  const [pinMode, setPinMode] = useState(null);
  const [config, setConfig] = useState(null);
  const [mode, setMode] = useState("ASAP");
  const [scheduledAt, setScheduledAt] = useState(null);
  const [customer, setCustomer] = useState({ name: "", email: "", phone: "" });
  const [vehicleType, setVehicleType] = useState("UBER_X");
  const [payment, setPayment] = useState({ key: "cash_later", method: "cash", timing: "later" });
  const [receipt, setReceipt] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Sheet state
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetWhich, setSheetWhich] = useState(null);

  useEffect(() => { api.config().then(setConfig).catch(() => {}); }, []);

  useEffect(() => {
    if (!origin || !destination) { setRoute(null); return; }
    let cancelled = false;
    fetchRoute(origin, destination)
      .then((r) => { if (!cancelled) setRoute(r); })
      .catch(() => setRoute(null));
    return () => { cancelled = true; };
  }, [origin, destination]);

  const tiers = config?.vehicleTiers;
  const selectedTier = tiers?.[vehicleType];
  const fare = useMemo(() => {
    if (!route || !selectedTier) return null;
    return computeFare({
      config,
      vehicleType,
      distanceMiles: route.distanceMiles,
      etaMin: route.etaMin,
      origin,
      destination,
      mode,
      scheduledAt,
      createdAt: new Date().toISOString(),
      routeGeoJSON: route.geojson,
    });
  }, [route, selectedTier, vehicleType, origin, destination, mode, scheduledAt, config]);

  const canGoStep2 = !!(origin && destination && route);
  const canGoStep3 = !!(vehicleType && fare);

  function openSheet(which) {
    setSheetWhich(which);
    setSheetOpen(true);
  }

  const NewarkCenter = { lat: 40.7357, lng: -74.1724 };
  const RADIUS_KM = 15;

  function isWithinRadius(lat, lng) {
    const dLat = (lat - NewarkCenter.lat) * 111;
    const dLng = (lng - NewarkCenter.lng) * 111 * Math.cos(NewarkCenter.lat * Math.PI / 180);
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

  function handleSheetChange(point) {
    if (sheetWhich === "origin") {
      if (isInNewYork(point.address)) { setError("Pickup cannot be in New York"); return; }
      if (!isWithinRadius(point.lat, point.lng)) { setError("Pickup must be within 15 km of Newark, NJ"); return; }
    }
    if (sheetWhich === "origin") setOrigin(point);
    else setDestination(point);
    setError("");
    setSheetOpen(false);
  }

  function handlePinDrop(which, point) {
    if (which === "origin") {
      if (isInNewYork(point.address)) { setError("Pickup cannot be in New York"); return; }
      if (!isWithinRadius(point.lat, point.lng)) { setError("Pickup must be within 15 km of Newark, NJ"); return; }
    }
    if (which === "origin") setOrigin(point);
    else setDestination(point);
    setPinMode(null);
    setError("");
  }

  function handleScheduleChange({ mode: m, scheduledAt: s }) {
    setMode(m);
    setScheduledAt(s);
  }

  async function handleSubmit() {
    setError("");
    if (!origin || !destination || !route) { setError("Select origin and destination"); return; }
    if (!customer.name || !customer.phone) { setError("Name and phone required"); return; }
    if (!vehicleType) { setError("Select a vehicle"); return; }
    if (payment.method === "zelle" && payment.timing === "now" && !receipt) {
      setError("Upload your Zelle receipt"); return;
    }
    setSubmitting(true);
    try {
      const hasReceipt = payment.method === "zelle" && payment.timing === "now" && !!receipt;
      const trip = await api.createTrip({
        customer,
        origin,
        destination,
        routeGeoJSON: route.geojson,
        distanceMiles: route.distanceMiles,
        etaMin: route.etaMin,
        mode,
        scheduledAt: mode === "SCHEDULED" ? new Date(scheduledAt).toISOString() : null,
        vehicleType,
        payment: { method: payment.method, timing: payment.timing },
        ...(hasReceipt ? { receiptBase64: receipt } : {}),
        consent: {
          channels: ["sms", "whatsapp"],
          method: "BROWSEWRAP_CLICK",
          textVersion: CONSENT_TEXT_VERSION,
        },
      });

      if (payment.method === "stripe" && payment.timing === "now") {
        const { url } = await api.stripeCheckout(trip.id);
        window.location.href = url;
        return;
      }
      navigate(`/trip/${trip.id}`);
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      {/* Map — full background */}
      <div className="fixed inset-0 top-14 bottom-0">
        <MapView
          origin={origin}
          destination={destination}
          routeGeoJSON={route?.geojson}
          pinMode={pinMode}
          onPinDrop={handlePinDrop}
        />
      </div>

      {/* Bottom content panel */}
      <div className="fixed bottom-0 left-0 right-0 top-14 flex flex-col pointer-events-none">
        <div className="flex-1" />

        <div className="bg-white rounded-t-2xl shadow-2xl pointer-events-auto max-h-[70vh] overflow-auto">
          {step === 1 && (
            <div className="p-4 space-y-3">
              <div className="space-y-2">
                <LocationCard
                  which="origin"
                  address={origin?.address}
                  onClick={() => openSheet("origin")}
                />
                <LocationCard
                  which="destination"
                  address={destination?.address}
                  onClick={() => openSheet("destination")}
                />
              </div>

              <ScheduleButton
                mode={mode}
                scheduledAt={scheduledAt}
                onChange={handleScheduleChange}
              />

              {canGoStep2 && (
                <button
                  onClick={() => setStep(2)}
                  className="w-full bg-amber-500 hover:bg-amber-600 text-white font-semibold py-3 rounded-xl transition-colors"
                >
                  Next
                </button>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-base">Choose a ride</h2>
                <button onClick={() => setStep(1)} className="text-sm text-slate-500 hover:text-slate-700">‹ Back</button>
              </div>

              <div className="space-y-2">
                {tiers && TIER_ORDER.filter((k) => tiers[k]).map((vt) => {
                  const tier = tiers[vt];
                  const f = route ? computeFare({
                    config,
                    vehicleType: vt,
                    distanceMiles: route.distanceMiles,
                    etaMin: route.etaMin,
                    origin,
                    destination,
                    mode,
                    scheduledAt,
                    createdAt: new Date().toISOString(),
                    routeGeoJSON: route.geojson,
                  }) : null;
                  return (
                    <VehicleCard
                      key={vt}
                      tierKey={vt}
                      tier={tier}
                      fare={f}
                      selected={vehicleType === vt}
                      onSelect={(v) => { setVehicleType(v); }}
                    />
                  );
                })}
              </div>

              {canGoStep3 && (
                <button
                  onClick={() => setStep(3)}
                  className="w-full bg-amber-500 hover:bg-amber-600 text-white font-semibold py-3 rounded-xl transition-colors"
                >
                  Next
                </button>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-base">Confirm & pay</h2>
                <button onClick={() => setStep(2)} className="text-sm text-slate-500 hover:text-slate-700">‹ Back</button>
              </div>

              {/* Summary */}
              <div className="bg-slate-50 rounded-xl p-4 text-sm space-y-1">
                <p className="font-semibold text-slate-700 mb-2 flex items-center gap-2">
                  <VehicleIcon tierKey={vehicleType} className="w-4 h-4" />
                  {selectedTier?.label || vehicleType} · {origin?.address?.split(",")[0]} → {destination?.address?.split(",")[0]}
                </p>
                <p className="text-slate-600">🕐 {mode === "SCHEDULED" ? new Date(scheduledAt).toLocaleString() : "ASAP (pickup in 30 mins)"}</p>
                <p className="text-slate-600">📍 {route ? `${route.distanceMiles.toFixed(1)} mi · ${Math.round(route.etaMin)} min` : "—"}</p>
              </div>

              <CustomerForm customer={customer} onChange={setCustomer} />

              <PaymentSelector value={payment} onChange={setPayment} />

              {payment.method === "zelle" && payment.timing === "now" && fare && (
                <ZelleInstructions config={config} amount={fare.total} currency={fare.currency} onReceipt={setReceipt} />
              )}

              <ConsentCallout />

              {error && <div className="text-red-600 text-sm">{error}</div>}

              <button
                disabled={submitting}
                onClick={handleSubmit}
                className="w-full bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition-colors"
              >
                {submitting ? "Booking..." : `Request ${selectedTier?.label || "ride"}`}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom sheet overlay */}
      {sheetOpen && (
        <LocationSheet
          which={sheetWhich}
          value={sheetWhich === "origin" ? origin : destination}
          onChange={handleSheetChange}
          onClose={() => setSheetOpen(false)}
          onRequestPin={(which) => {
            setPinMode(which);
            setSheetOpen(false);
          }}
        />
      )}
    </>
  );
}