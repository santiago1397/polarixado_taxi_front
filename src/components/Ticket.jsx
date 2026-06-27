import { QRCodeCanvas } from "qrcode.react";
import { fmtMoney, bagTypeLabel } from "../lib/fare.js";
import { VehicleIcon, BagIcon } from "../lib/tierIcons.jsx";
import { Users } from "lucide-react";

export default function Ticket({ trip, tiers }) {
  if (!trip) return null;
  const when = trip.mode === "SCHEDULED" ? new Date(trip.scheduledAt).toLocaleString() : "ASAP";
  const url = `${import.meta.env.VITE_PUBLIC_URL || window.location.origin}/trip/${trip.id}`;

  const showDriver = ["CONFIRMED", "EN_ROUTE", "COMPLETED"].includes(trip.state);
  const stateColors = {
    CONFIRMED: "bg-green-600 text-white",
    EN_ROUTE: "bg-blue-600 text-white",
    COMPLETED: "bg-emerald-700 text-white",
    PENDING_PAYMENT: "bg-amber-500 text-white",
    CANCELLED: "bg-red-600 text-white",
  };
  const stateClass = stateColors[trip.state] || "bg-slate-900 text-white";
  const driver = trip.driver;
  const tier = tiers?.[trip.vehicleType];
  return (
    <div className="bg-white border rounded-2xl p-6 max-w-xl mx-auto shadow">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">Trip Ticket</h2>
          <p className="text-xs text-slate-500">ID: <span className="font-mono">{trip.id}</span></p>
        </div>
        <span className={`px-2 py-1 text-xs rounded font-semibold ${stateClass}`}>{trip.state}</span>
      </div>

      <div className="mt-4 text-sm space-y-1">
        <p><b>When:</b> {when}</p>
        <p><b>From:</b> {trip.origin.address}</p>
        <p><b>To:</b> {trip.destination.address}</p>
        <p className="flex items-center gap-2">
          <b>Vehicle:</b>
          <VehicleIcon tierKey={trip.vehicleType} className="w-4 h-4 inline" />
          <span>{tier?.label || trip.vehicleType}</span>
          {tier && (
            <span className="text-slate-500 inline-flex items-center gap-2">
              · <Users className="w-3.5 h-3.5" /> {tier.seats}
              · <BagIcon bagType={tier.bagType} className="w-3.5 h-3.5" /> {tier.bags} {bagTypeLabel(tier.bagType, tier.bags)}
            </span>
          )}
        </p>
        <p><b>Distance:</b> {trip.distanceMiles.toFixed(2)} mi · <b>ETA:</b> {Math.round(trip.etaMin)} min</p>
      </div>

      <div className="mt-4 border-t pt-3">
        <h3 className="font-semibold">Fare</h3>
        {(() => {
          const rows = Array.isArray(trip.fare?.breakdown) && trip.fare.breakdown.length
            ? trip.fare.breakdown
            : [
                { label: "Base", value: trip.fare.base },
                { label: `Distance (${trip.distanceMiles.toFixed(2)} mi)`, value: trip.fare.perMileTotal },
                ...(trip.fare.perMinuteTotal > 0 ? [{ label: `Time (${Math.round(trip.etaMin)} min)`, value: trip.fare.perMinuteTotal }] : []),
                ...(trip.fare.tollAmount > 0 ? [{ label: "Tolls", value: trip.fare.tollAmount }] : []),
                { label: "Total", value: trip.fare.total, total: true },
              ];
          return rows.map((row, i) => (
            <div key={i} className={`flex justify-between text-sm ${row.total ? "font-bold" : ""}`}>
              <span>{row.label}</span>
              <span>{fmtMoney(row.value, trip.fare.currency)}</span>
            </div>
          ));
        })()}
      </div>

      <div className="mt-3 text-sm">
        <p><b>Payment:</b> {trip.payment.method} ({trip.payment.timing}) — <i>{trip.payment.status}</i></p>
        <p><b>Customer:</b> {[
          trip.customer.name,
          trip.customer.email,
          trip.customer.phone,
        ].filter(Boolean).join(" · ")}</p>
      </div>

      {showDriver && driver && (
        <div className="mt-3 border-t pt-3">
          <h3 className="font-semibold">Driver</h3>
          <div className="flex items-center gap-3 mt-1">
            <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-lg">👤</div>
            <div className="text-sm">
              <p className="font-medium">{driver.name}</p>
              <p className="text-slate-500">{driver.phone}</p>
            </div>
            <div className="flex gap-2">
              <a
                href={`tel:${driver.phone}`}
                className="flex items-center gap-1 bg-blue-100 text-blue-700 px-3 py-1.5 rounded-full text-xs font-medium hover:bg-blue-200 transition-colors"
              >
                📞 Call
              </a>
              <a
                href={`sms:${driver.phone}`}
                className="flex items-center gap-1 bg-purple-100 text-purple-700 px-3 py-1.5 rounded-full text-xs font-medium hover:bg-purple-200 transition-colors"
              >
                💬 Text
              </a>
              <a
                href={`https://wa.me/${driver.phone.replace(/\D/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 bg-green-100 text-green-700 px-3 py-1.5 rounded-full text-xs font-medium hover:bg-green-200 transition-colors"
              >
                WhatsApp
              </a>
            </div>
          </div>
          <div className="mt-2 text-sm text-slate-600">
            <p>{driver.vehicleMake} · {driver.vehicleColor} · {driver.vehicleYear}</p>
            <p>License: <span className="font-mono">{driver.vehiclePlate}</span></p>
          </div>
        </div>
      )}

      <div className="mt-4 flex justify-center">
        <QRCodeCanvas value={url} size={160} />
      </div>
      <p className="text-center text-xs text-slate-500 mt-1">Scan to view trip</p>
    </div>
  );
}
