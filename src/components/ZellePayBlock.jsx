import { useState } from "react";
import { api } from "../lib/api.js";
import { fmtMoney } from "../lib/fare.js";

export default function ZellePayBlock({ trip, config, onReceiptUploaded }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [justUploaded, setJustUploaded] = useState(false);
  const [copied, setCopied] = useState(false);

  const method = String(trip?.payment?.method || "").toLowerCase();
  const status = String(trip?.payment?.status || "").toLowerCase();
  const isZelleNow = method === "zelle";
  const isZelleLater = method === "zelle_later";
  const isZelle = isZelleNow || isZelleLater;

  if (!isZelle) return null;
  if (status === "paid") return null;

  const alreadyHasReceipt = !!trip?.payment?.hasReceipt;
  const pendingVerification = status === "pending_verification";

  const amount = fmtMoney(trip.fare.total, trip.fare.currency);
  const zelleHandle = config?.zelleHandle || "";
  const zelleName = config?.zelleName || "";
  const mailto = zelleHandle
    ? `mailto:${zelleHandle}?subject=${encodeURIComponent(`Taxi payment ${trip.id}`)}&body=${encodeURIComponent(`Trip ${trip.id} — ${amount}`)}`
    : null;

  const heading = isZelleLater ? "Pay with Zelle (at end of trip)" : "Pay with Zelle";
  const badge = pendingVerification
    ? { text: "Pending verification", cls: "bg-amber-100 text-amber-800" }
    : isZelleLater
      ? { text: "Pay at end of trip", cls: "bg-blue-100 text-blue-800" }
      : { text: "Awaiting payment", cls: "bg-slate-100 text-slate-700" };

  async function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      await api.uploadReceipt(trip.id, dataUrl);
      setJustUploaded(true);
      onReceiptUploaded?.();
    } catch (err) {
      setError(err.message || "upload failed");
    } finally {
      setUploading(false);
    }
  }

  function copyHandle() {
    if (!zelleHandle) return;
    navigator.clipboard?.writeText(zelleHandle);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="bg-white border-2 border-purple-300 rounded-2xl p-5 max-w-xl mx-auto shadow mb-3">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-purple-800">{heading}</h3>
        <span className={`text-xs px-2 py-1 rounded ${badge.cls}`}>{badge.text}</span>
      </div>

      <p className="mt-2 text-sm text-slate-600">Amount due</p>
      <p className="text-3xl font-bold text-slate-900">{amount}</p>

      <div className="mt-4 flex flex-col sm:flex-row gap-4 items-center">
        <img
          src="/zelle-qr.png"
          alt="Zelle QR"
          className="w-44 h-44 rounded-lg border border-purple-200 bg-white object-contain"
        />
        <div className="flex-1 w-full text-sm">
          <p className="text-slate-500">Send to</p>
          <p className="font-semibold">{zelleName || "—"}</p>
          <div className="mt-1 flex items-center gap-2">
            <code className="bg-slate-100 px-2 py-1 rounded text-xs break-all">{zelleHandle || "—"}</code>
            {zelleHandle && (
              <button
                onClick={copyHandle}
                className="text-xs px-2 py-1 border rounded hover:bg-slate-50"
              >
                {copied ? "Copied" : "Copy"}
              </button>
            )}
          </div>
          {mailto && (
            <a
              href={mailto}
              className="mt-3 inline-block text-xs px-3 py-1.5 bg-purple-100 text-purple-800 rounded-full hover:bg-purple-200"
            >
              ✉ Email payment notice
            </a>
          )}
          <p className="mt-3 text-xs text-slate-500">
            {isZelleLater
              ? <>After the ride, open your bank app → Zelle → scan this QR or use the handle above. Reference trip <span className="font-mono">{trip.id}</span> in the memo.</>
              : <>Open your bank app → Zelle → scan this QR or use the handle above. Reference trip <span className="font-mono">{trip.id}</span> in the memo.</>}
          </p>
        </div>
      </div>

      <div className="mt-4 border-t pt-3">
        {alreadyHasReceipt || justUploaded ? (
          <p className="text-sm text-green-700">
            ✓ Receipt received. We'll confirm your payment shortly.
          </p>
        ) : (
          <label className="block">
            <span className="text-sm font-medium">
              {isZelleLater ? "Already paid? Upload Zelle receipt" : "Upload Zelle receipt screenshot"}
            </span>
            <input
              type="file"
              accept="image/*"
              onChange={handleFile}
              disabled={uploading}
              className="mt-1 block w-full text-sm"
            />
            {uploading && <p className="text-xs text-slate-500 mt-1">Uploading…</p>}
            {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
          </label>
        )}
      </div>
    </div>
  );
}
