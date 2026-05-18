import { useState } from "react";

const PAY_NOW = [
  { key: "stripe_now", method: "stripe", timing: "now", label: "Card via Stripe" },
  { key: "zelle_now", method: "zelle", timing: "now", label: "Zelle (upload receipt)" },
];

const PAY_AT_END = [
  { key: "cash_later", method: "cash", timing: "later", label: "Cash" },
  { key: "zelle_later", method: "zelle_later", timing: "later", label: "Zelle" },
  { key: "cashapp_later", method: "cashapp", timing: "later", label: "Cash App" },
];

export default function PaymentSelector({ value, onChange }) {
  const [payNowOpen, setPayNowOpen] = useState(false);

  const selected = PAY_NOW.concat(PAY_AT_END).find((o) => o.key === value?.key) || PAY_AT_END[0];

  return (
    <div className="bg-white border rounded-xl overflow-hidden">
      <div
        className="px-4 py-3 flex items-center justify-between cursor-pointer hover:bg-slate-50"
        onClick={() => setPayNowOpen(!payNowOpen)}
      >
        <div>
          <p className="font-semibold text-sm">Payment</p>
          <p className="text-xs text-slate-500">
            {selected.label}
          </p>
        </div>
        <span className={`text-slate-400 transition-transform ${payNowOpen ? "rotate-180" : ""}`}>›</span>
      </div>

      {payNowOpen && (
        <div className="border-t px-4 py-3 space-y-3">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase mb-2">Pay now</p>
            {PAY_NOW.map((o) => (
              <label key={o.key} className="flex items-center gap-2 py-2 cursor-pointer">
                <input
                  type="radio"
                  name="payment"
                  checked={value?.key === o.key}
                  onChange={() => { onChange(o); setPayNowOpen(false); }}
                />
                <span className="text-sm">{o.label}</span>
              </label>
            ))}
          </div>
          <div className="border-t pt-3">
            <p className="text-xs font-medium text-slate-500 uppercase mb-2">Pay during trip</p>
            {PAY_AT_END.map((o) => (
              <label key={o.key} className="flex items-center gap-2 py-2 cursor-pointer">
                <input
                  type="radio"
                  name="payment"
                  checked={value?.key === o.key}
                  onChange={() => { onChange(o); setPayNowOpen(false); }}
                />
                <span className="text-sm">{o.label}</span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}