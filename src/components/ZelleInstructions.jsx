import { useState } from "react";
import { fmtMoney } from "../lib/fare.js";

export default function ZelleInstructions({ config, amount, currency, onReceipt }) {
  const [preview, setPreview] = useState(null);

  function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      setPreview(dataUrl);
      onReceipt(dataUrl);
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm">
      <h3 className="font-semibold mb-2">Zelle payment instructions</h3>
      <p>Send <b>{fmtMoney(amount, currency)}</b> via Zelle to:</p>
      <p className="mt-1"><b>{config?.zelleName}</b></p>
      <p><code>{config?.zelleHandle}</code></p>
      <div className="mt-3">
        <label className="block text-xs font-medium mb-1">Upload receipt screenshot</label>
        <input type="file" accept="image/*" onChange={handleFile} />
        {preview && <img src={preview} alt="receipt" className="mt-2 max-h-48 rounded border" />}
      </div>
      <p className="text-xs text-slate-600 mt-2">Your booking will be marked <b>PENDING VERIFICATION</b> until we confirm the payment.</p>
    </div>
  );
}
