import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../lib/api.js";
import { CustomerForm } from "../components/BookingForm.jsx";
import PaymentSelector from "../components/PaymentSelector.jsx";
import ZelleInstructions from "../components/ZelleInstructions.jsx";
import ConsentCallout, { CONSENT_TEXT_VERSION } from "../components/ConsentCallout.jsx";
import { fetchRoute } from "../lib/mapbox.js";
import { computeFare } from "../lib/fare.js";
import MapView from "../components/MapView.jsx";
import LocationSheet from "../components/LocationSheet.jsx";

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
  return /,\s*NY\b/i.test(addr) || /\bNYC\b/i.test(addr) ||
    /\bBrooklyn\b/i.test(addr) || /\bQueens\b/i.test(addr) || /\bBronx\b/i.test(addr) ||
    /\bManhattan\b/i.test(addr) || /\bStaten Island\b/i.test(addr);
}

export default function DealBookingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [deal, setDeal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [origin, setOrigin] = useState(null);
  const [routeOutbound, setRouteOutbound] = useState(null);
  const [routeReturn, setRouteReturn] = useState(null);
  const [config, setConfig] = useState(null);
  const [customer, setCustomer] = useState({ name: "", email: "", phone: "" });
  const [payment, setPayment] = useState({ key: "cash_later", method: "cash", timing: "later" });
  const [receipt, setReceipt] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetWhich, setSheetWhich] = useState(null);
  const [pinMode, setPinMode] = useState(null);
  const [userDepartAt, setUserDepartAt] = useState("");
  const [userReturnAt, setUserReturnAt] = useState("");

  useEffect(() => {
    api.deals.get(id).then(setDeal).catch(() => {}).finally(() => setLoading(false));
    api.config().then(setConfig).catch(() => {});
  }, [id]);

  useEffect(() => {
    if (!origin || !deal) { setRouteOutbound(null); setRouteReturn(null); return; }
    let cancelled = false;
    Promise.all([
      fetchRoute(origin, { lat: deal.destLat, lng: deal.destLng, address: deal.destination }),
      fetchRoute({ lat: deal.destLat, lng: deal.destLng, address: deal.destination }, origin),
    ]).then(([out, ret]) => {
      if (!cancelled) { setRouteOutbound(out); setRouteReturn(ret); }
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [origin, deal]);

  function openSheet() {
    setSheetWhich("origin");
    setSheetOpen(true);
  }

  function handleSheetChange(point) {
    if (isInNewYork(point.address)) { setError("Pickup must be in NJ, not New York"); return; }
    if (!isWithinRadius(point.lat, point.lng)) { setError("Pickup must be within 15 km of Newark, NJ"); return; }
    setOrigin(point);
    setError("");
    setSheetOpen(false);
  }

  function handlePinDrop(point) {
    if (isInNewYork(point.address)) { setError("Pickup must be in NJ"); return; }
    if (!isWithinRadius(point.lat, point.lng)) { setError("Pickup must be within 15 km of Newark, NJ"); return; }
    setOrigin(point);
    setPinMode(null);
    setError("");
  }

  async function handleBook() {
    if (!origin) { setError("Select a pickup location"); return; }
    if (!customer.name || !customer.phone) { setError("Name and phone required"); return; }
    if (!userDepartAt || !userReturnAt) { setError("Select your depart and return times"); return; }
    if (!routeOutbound || !routeReturn) { setError("Could not calculate route"); return; }
    if (payment.method === "zelle" && payment.timing === "now" && !receipt) {
      setError("Upload your Zelle receipt"); return;
    }
    setSubmitting(true);
    try {
      const result = await api.deals.book(deal.id, {
        customer,
        origin,
        distanceMilesOutbound: routeOutbound.distanceMiles,
        etaMinOutbound: routeOutbound.etaMin,
        distanceMilesReturn: routeReturn.distanceMiles,
        etaMinReturn: routeReturn.etaMin,
        payment: { method: payment.method, timing: payment.timing },
        departureAt: userDepartAt,
        returnAt: userReturnAt,
        consent: {
          channels: ["sms", "whatsapp"],
          method: "BROWSEWRAP_CLICK",
          textVersion: CONSENT_TEXT_VERSION,
        },
      });
      if (payment.method === "zelle" && payment.timing === "now") {
        await api.uploadReceipt(result.outboundTripId, receipt);
      }
      navigate(`/trip/${result.outboundTripId}?group=${result.groupId}&return=${result.returnTripId}`);
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <div className="text-center py-20 text-slate-400">Loading deal...</div>;
  if (!deal) return <div className="text-center py-20 text-red-500">Deal not found</div>;

  const departure = new Date(deal.departureAt);
  const returnTime = new Date(deal.returnAt);
  const dealTier = config?.vehicleTiers?.[deal.vehicleType];
  const outboundOrigin = origin ? { address: origin.address, lat: origin.lat, lng: origin.lng } : null;
  const outboundDest = { address: deal.destination, lat: deal.destLat, lng: deal.destLng };
  const outboundFare = (routeOutbound && dealTier && origin)
    ? computeFare({
        config,
        vehicleType: deal.vehicleType,
        distanceMiles: routeOutbound.distanceMiles,
        etaMin: routeOutbound.etaMin,
        origin: outboundOrigin,
        destination: outboundDest,
        mode: "SCHEDULED",
        scheduledAt: userDepartAt || deal.departureAt,
        isDeal: true,
        routeGeoJSON: routeOutbound.geojson,
      })
    : null;
  const returnFare = (routeReturn && dealTier && origin)
    ? computeFare({
        config,
        vehicleType: deal.vehicleType,
        distanceMiles: routeReturn.distanceMiles,
        etaMin: routeReturn.etaMin,
        origin: outboundDest,
        destination: outboundOrigin,
        mode: "SCHEDULED",
        scheduledAt: userReturnAt || deal.returnAt,
        isDeal: true,
        routeGeoJSON: routeReturn.geojson,
      })
    : null;
  const totalFare = outboundFare && returnFare ? outboundFare.total + returnFare.total : null;

  return (
    <div className="min-h-full bg-slate-50">
      {/* Hero image */}
      {deal.imageUrl ? (
        <div className="relative h-56">
          <img src={deal.imageUrl} alt={deal.title} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          <div className="absolute bottom-4 left-4 text-white">
            <h1 className="text-2xl font-bold">{deal.title}</h1>
            {deal.description && <p className="text-sm text-white/80 mt-1">{deal.description}</p>}
          </div>
        </div>
      ) : (
        <div className="bg-slate-900 text-white px-4 py-6">
          <h1 className="text-2xl font-bold">{deal.title}</h1>
          {deal.description && <p className="text-slate-400 text-sm mt-1">{deal.description}</p>}
        </div>
      )}

      {/* Schedules */}
      <div className="bg-white border-b px-4 py-4 space-y-3">
        <div className="flex gap-6">
          <div>
            <p className="text-xs text-slate-500 uppercase tracking-wide">Depart</p>
            <p className="font-bold">{departure.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</p>
            <p className="text-amber-600 font-semibold">{departure.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</p>
          </div>
          <div className="text-slate-300 text-2xl">→</div>
          <div>
            <p className="text-xs text-slate-500 uppercase tracking-wide">Return</p>
            <p className="font-bold">{returnTime.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</p>
            <p className="text-amber-600 font-semibold">{returnTime.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</p>
          </div>
          <div className="ml-auto text-right">
            <p className="text-xs text-slate-500">Deal Price</p>
            <p className="text-2xl font-bold text-slate-900">${deal.price}</p>
            <p className="text-xs text-slate-500">{deal.passengerCount} passengers · ↺ Round trip</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-xs text-slate-500">Your depart time</label>
            <input
              type="datetime-local"
              className="w-full border rounded-lg px-3 py-2 text-sm"
              value={userDepartAt}
              onChange={(e) => setUserDepartAt(e.target.value)}
            />
          </div>
          <div>
            <label className="text-xs text-slate-500">Your return time</label>
            <input
              type="datetime-local"
              className="w-full border rounded-lg px-3 py-2 text-sm"
              value={userReturnAt}
              onChange={(e) => setUserReturnAt(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Destination */}
      <div className="bg-white border-b px-4 py-3 flex items-center gap-2">
        <span className="text-lg">📍</span>
        <span className="text-sm text-slate-700">{deal.destination}</span>
      </div>

      {/* Map for pickup selection */}
      <div className="relative">
        <div className="h-72 bg-slate-200">
          <MapView
            origin={origin}
            destination={{ lat: deal.destLat, lng: deal.destLng, address: deal.destination }}
            routeGeoJSON={routeOutbound?.geojson}
            pinMode={pinMode}
            onPinDrop={handlePinDrop}
          />
        </div>
        <button
          onClick={openSheet}
          className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-white shadow-lg px-4 py-2 rounded-xl text-sm font-semibold z-10"
        >
          {origin ? "Change pickup" : "Select pickup location"}
        </button>
      </div>

      {/* Route info */}
      {routeOutbound && routeReturn && (
        <div className="mx-4 mt-4 bg-white border rounded-xl p-4 text-sm space-y-1">
          <p className="font-semibold">Trip summary</p>
          <p>Outbound: {routeOutbound.distanceMiles.toFixed(1)} mi · ~{Math.round(routeOutbound.etaMin)} min</p>
          <p>Return: {routeReturn.distanceMiles.toFixed(1)} mi · ~{Math.round(routeReturn.etaMin)} min</p>
          {totalFare && (
            <p className="text-amber-600 font-semibold">Estimated fare: ${totalFare.toFixed(2)} (both trips)</p>
          )}
        </div>
      )}

      {/* Forms */}
      <div className="p-4 space-y-3">
        <CustomerForm customer={customer} onChange={setCustomer} />
        <PaymentSelector value={payment} onChange={setPayment} />

        {payment.method === "zelle" && payment.timing === "now" && totalFare && config && (
          <ZelleInstructions config={config} amount={totalFare} currency={config.currency} onReceipt={setReceipt} />
        )}

        <ConsentCallout />

        {error && <div className="text-red-600 text-sm bg-red-50 p-3 rounded-lg">{error}</div>}

        <button
          disabled={submitting || !origin || !routeOutbound || !routeReturn || !userDepartAt || !userReturnAt}
          onClick={handleBook}
          className="w-full bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition-colors"
        >
          {submitting ? "Booking..." : `Book for $${deal.price}`}
        </button>
      </div>

      {sheetOpen && (
        <LocationSheet
          which={sheetWhich}
          value={origin}
          onChange={handleSheetChange}
          onClose={() => setSheetOpen(false)}
          onRequestPin={() => { setSheetOpen(false); setPinMode("origin"); }}
        />
      )}
    </div>
  );
}