const OPTIONS = [
  { key: "stripe_now", method: "stripe", timing: "now", label: "Pay now (Card via Stripe)" },
  { key: "zelle_now", method: "zelle", timing: "now", label: "Pay now (Zelle — upload receipt)" },
  { key: "cash_later", method: "cash", timing: "later", label: "Pay at end — Cash" },
  { key: "zelle_later", method: "zelle_later", timing: "later", label: "Pay at end — Zelle" },
  { key: "cashapp_later", method: "cashapp", timing: "later", label: "Pay at end — Cash App" },
];

export default function PaymentSelector({ value, onChange }) {
  return (
    <div className="bg-white border rounded-xl p-4">
      <h3 className="font-semibold mb-2">Payment</h3>
      <div className="space-y-2">
        {OPTIONS.map((o) => (
          <label key={o.key} className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="payment"
              checked={value?.key === o.key}
              onChange={() => onChange(o)}
            />
            {o.label}
          </label>
        ))}
      </div>
    </div>
  );
}
