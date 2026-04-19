import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import MapView from "../components/MapView.jsx";
import AddressSearch from "../components/AddressSearch.jsx";
import FareSummary from "../components/FareSummary.jsx";
import PaymentSelector from "../components/PaymentSelector.jsx";
import ZelleInstructions from "../components/ZelleInstructions.jsx";
import BookingForm from "../components/BookingForm.jsx";
import { fetchRoute } from "../lib/mapbox.js";
import { computeFare } from "../lib/fare.js";
import { api } from "../lib/api.js";

export default function Home() {
  const navigate = useNavigate();
  const [origin, setOrigin] = useState(null);
  const [destination, setDestination] = useState(null);
  const [route, setRoute] = useState(null);
  const [pinMode, setPinMode] = useState(null); // "origin" | "destination"
  const [config, setConfig] = useState(null);
  const [mode, setMode] = useState("ASAP");
  const [scheduledAt, setScheduledAt] = useState(null);
  const [customer, setCustomer] = useState({ name: "", email: "", phone: "" });
  const [payment, setPayment] = useState({ key: "stripe_now", method: "stripe", timing: "now", label: "" });
  const [receipt, setReceipt] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { api.config().then(setConfig).catch(() => {}); }, []);

  useEffect(() => {
    if (!origin || !destination) { setRoute(null); return; }
    let cancelled = false;
    fetchRoute(origin, destination).then((r) => { if (!cancelled) setRoute(r); }).catch(() => setRoute(null));
    return () => { cancelled = true; };
  }, [origin, destination]);

  const fare = useMemo(() => {
    if (!route || !config) return null;
    return computeFare(route.distanceKm, config);
  }, [route, config]);

  function handlePinDrop(which, point) {
    if (which === "origin") setOrigin(point);
    else setDestination(point);
    setPinMode(null);
  }

  async function handleSubmit() {
    setError("");
    if (!origin || !destination || !route) { setError("Select origin and destination"); return; }
    if (!customer.name || !customer.email) { setError("Name and email required"); return; }
    if (mode === "SCHEDULED" && !scheduledAt) { setError("Pick a time"); return; }
    if (payment.method === "zelle" && payment.timing === "now" && !receipt) {
      setError("Upload your Zelle receipt"); return;
    }
    setSubmitting(true);
    try {
      const trip = await api.createTrip({
        customer,
        origin,
        destination,
        routeGeoJSON: route.geojson,
        distanceKm: route.distanceKm,
        etaMin: route.etaMin,
        mode,
        scheduledAt: mode === "SCHEDULED" ? new Date(scheduledAt).toISOString() : null,
        payment: { method: payment.method, timing: payment.timing },
      });

      if (payment.method === "zelle" && payment.timing === "now") {
        await api.uploadReceipt(trip.id, receipt);
        navigate(`/trip/${trip.id}`);
        return;
      }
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
    <div className="max-w-6xl mx-auto px-4 pt-6 pb-2">
      <div className="bg-slate-900 text-white rounded-2xl px-6 py-5 flex flex-col sm:flex-row sm:items-center gap-4 mb-6">
        <div className="text-3xl">🚕</div>
        <div>
          <h1 className="text-xl font-bold leading-tight">Book your ride in seconds</h1>
          <p className="text-slate-300 text-sm mt-1">
            Enter a pickup and drop-off address, choose ASAP or schedule for later, pick your payment method, and you're done — your driver gets notified right away.
          </p>
        </div>
      </div>
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 p-4 max-w-6xl mx-auto">
      <div className="h-[480px] lg:h-auto lg:min-h-[560px]">
        <MapView
          origin={origin}
          destination={destination}
          routeGeoJSON={route?.geojson}
          pinMode={pinMode}
          onPinDrop={handlePinDrop}
        />
        {pinMode && (
          <div className="mt-2 text-sm bg-amber-100 border border-amber-300 rounded p-2">
            Click on the map to drop a pin for <b>{pinMode}</b>.
            <button className="ml-2 underline" onClick={() => setPinMode(null)}>cancel</button>
          </div>
        )}
      </div>

      <div className="space-y-3">
        <div className="bg-white border rounded-xl p-4 space-y-3">
          <div className="flex items-end gap-2">
            <div className="flex-1"><AddressSearch label="Pickup" value={origin} onChange={setOrigin} placeholder="Search NJ/NY address..." /></div>
            <button className="px-2 py-2 text-xs border rounded" onClick={() => setPinMode("origin")}>📍 Pin</button>
          </div>
          <div className="flex items-end gap-2">
            <div className="flex-1"><AddressSearch label="Dropoff" value={destination} onChange={setDestination} placeholder="Search NJ/NY address..." /></div>
            <button className="px-2 py-2 text-xs border rounded" onClick={() => setPinMode("destination")}>📍 Pin</button>
          </div>
        </div>

        {route && fare && (
          <FareSummary distanceKm={route.distanceKm} etaMin={route.etaMin} fare={fare} />
        )}

        <BookingForm
          mode={mode}
          scheduledAt={scheduledAt}
          customer={customer}
          onChange={(v) => { setMode(v.mode); setScheduledAt(v.scheduledAt); setCustomer(v.customer); }}
        />

        <PaymentSelector value={payment} onChange={setPayment} />

        {payment.method === "zelle" && payment.timing === "now" && fare && (
          <ZelleInstructions config={config} amount={fare.total} currency={fare.currency} onReceipt={setReceipt} />
        )}

        {error && <div className="text-red-600 text-sm">{error}</div>}

        <button
          disabled={submitting}
          onClick={handleSubmit}
          className="w-full bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-semibold py-3 rounded-xl"
        >
          {submitting ? "Booking..." : "Book trip"}
        </button>
      </div>
    </div>
    </>
  );
}
