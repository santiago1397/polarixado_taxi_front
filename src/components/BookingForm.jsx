import { useState } from "react";

export default function BookingForm({ mode, scheduledAt, customer, onChange }) {
  function update(patch) {
    onChange({ mode, scheduledAt, customer, ...patch });
  }
  function setCustomer(patch) {
    update({ customer: { ...customer, ...patch } });
  }

  return (
    <div className="bg-white border rounded-xl p-4 space-y-3">
      <h3 className="font-semibold">When & who</h3>
      <div className="flex gap-3 text-sm">
        <label className="flex items-center gap-1">
          <input type="radio" checked={mode === "ASAP"} onChange={() => update({ mode: "ASAP", scheduledAt: null })} />
          ASAP
        </label>
        <label className="flex items-center gap-1">
          <input type="radio" checked={mode === "SCHEDULED"} onChange={() => update({ mode: "SCHEDULED" })} />
          Schedule
        </label>
      </div>
      {mode === "SCHEDULED" && (
        <input
          type="datetime-local"
          className="border rounded px-2 py-1 text-sm"
          value={scheduledAt || ""}
          onChange={(e) => update({ scheduledAt: e.target.value })}
        />
      )}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <input className="border rounded px-2 py-1 text-sm" placeholder="Your name" value={customer.name}
          onChange={(e) => setCustomer({ name: e.target.value })} />
        <input className="border rounded px-2 py-1 text-sm" placeholder="Email" value={customer.email}
          onChange={(e) => setCustomer({ email: e.target.value })} />
        <input className="border rounded px-2 py-1 text-sm" placeholder="Phone" value={customer.phone}
          onChange={(e) => setCustomer({ phone: e.target.value })} />
      </div>
    </div>
  );
}

export function CustomerForm({ customer, onChange }) {
  function setCustomer(patch) {
    onChange({ ...customer, ...patch });
  }
  return (
    <div className="bg-white border rounded-xl p-4 space-y-3">
      <h3 className="font-semibold">Your details</h3>
      <input className="w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" placeholder="Your name" value={customer.name || ""}
        onChange={(e) => setCustomer({ name: e.target.value })} />
      <input className="w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" placeholder="Phone" value={customer.phone || ""}
        onChange={(e) => setCustomer({ phone: e.target.value })} />
      <input className="w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" placeholder="Email (optional)" value={customer.email || ""}
        onChange={(e) => setCustomer({ email: e.target.value })} />
    </div>
  );
}