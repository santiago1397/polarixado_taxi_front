import { QRCodeCanvas } from "qrcode.react";
import { fmtMoney } from "../lib/fare.js";

export default function Ticket({ trip }) {
  if (!trip) return null;
  const when = trip.mode === "SCHEDULED" ? new Date(trip.scheduledAt).toLocaleString() : "ASAP";
  const url = `${import.meta.env.VITE_PUBLIC_URL || window.location.origin}/trip/${trip.id}`;
  return (
    <div className="bg-white border rounded-2xl p-6 max-w-xl mx-auto shadow">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">Trip Ticket</h2>
          <p className="text-xs text-slate-500">ID: <span className="font-mono">{trip.id}</span></p>
        </div>
        <span className="px-2 py-1 text-xs rounded bg-slate-900 text-white">{trip.state}</span>
      </div>

      <div className="mt-4 text-sm space-y-1">
        <p><b>When:</b> {when}</p>
        <p><b>From:</b> {trip.origin.address}</p>
        <p><b>To:</b> {trip.destination.address}</p>
        <p><b>Distance:</b> {trip.distanceKm.toFixed(2)} km · <b>ETA:</b> {Math.round(trip.etaMin)} min</p>
      </div>

      <div className="mt-4 border-t pt-3">
        <h3 className="font-semibold">Fare</h3>
        <div className="flex justify-between text-sm"><span>Base</span><span>{fmtMoney(trip.fare.base, trip.fare.currency)}</span></div>
        <div className="flex justify-between text-sm"><span>Distance</span><span>{fmtMoney(trip.fare.perKmTotal, trip.fare.currency)}</span></div>
        <div className="flex justify-between font-bold"><span>Total</span><span>{fmtMoney(trip.fare.total, trip.fare.currency)}</span></div>
      </div>

      <div className="mt-3 text-sm">
        <p><b>Payment:</b> {trip.payment.method} ({trip.payment.timing}) — <i>{trip.payment.status}</i></p>
        <p><b>Customer:</b> {trip.customer.name} · {trip.customer.email}{trip.customer.phone ? ` · ${trip.customer.phone}` : ""}</p>
      </div>

      <div className="mt-4 flex justify-center">
        <QRCodeCanvas value={url} size={160} />
      </div>
      <p className="text-center text-xs text-slate-500 mt-1">Scan to view trip</p>
    </div>
  );
}
