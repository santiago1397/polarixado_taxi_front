import { QRCodeCanvas } from "qrcode.react";
import { fmtMoney } from "../lib/fare.js";

const MOCK_VEHICLES = {
  uber_x: { make: "Toyota Camry", color: "Silver", year: 2021 },
  uber_xl: { make: "Honda Pilot", color: "Black", year: 2022 },
};

export default function Ticket({ trip }) {
  if (!trip) return null;
  const when = trip.mode === "SCHEDULED" ? new Date(trip.scheduledAt).toLocaleString() : "ASAP";
  const url = `${import.meta.env.VITE_PUBLIC_URL || window.location.origin}/trip/${trip.id}`;

  const showDriver = ["CONFIRMED", "EN_ROUTE", "COMPLETED"].includes(trip.state);
  const driver = trip.driver;
  const vehicle = driver
    ? { make: driver.vehicleMake, color: driver.vehicleColor, year: driver.vehicleYear }
    : MOCK_VEHICLES[trip.vehicleType] || MOCK_VEHICLES.uber_x;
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
        <p><b>Vehicle:</b> {trip.vehicleType === "uber_xl" ? "Uber XL (6pax)" : "Uber X (4pax)"}</p>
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
            <p>🚗 {vehicle.make} · {vehicle.color} · {vehicle.year}</p>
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
