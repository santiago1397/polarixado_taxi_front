import { useEffect, useState } from "react";
import { api } from "../lib/api.js";
import { fmtMoney } from "../lib/fare.js";

export default function Admin() {
  const [pw, setPw] = useState(sessionStorage.getItem("adminpw") || "");
  const [authed, setAuthed] = useState(!!sessionStorage.getItem("adminpw"));
  const [trips, setTrips] = useState([]);
  const [err, setErr] = useState("");
  const [receipt, setReceipt] = useState(null);

  async function load() {
    try {
      const list = await api.admin.list(pw);
      setTrips(list);
      setAuthed(true);
      sessionStorage.setItem("adminpw", pw);
      setErr("");
    } catch (e) {
      setErr(e.message);
      setAuthed(false);
      sessionStorage.removeItem("adminpw");
    }
  }

  useEffect(() => { if (authed) load(); /* eslint-disable-next-line */ }, []);

  async function act(fn) {
    try { await fn(); await load(); } catch (e) { setErr(e.message); }
  }

  if (!authed) {
    return (
      <div className="max-w-sm mx-auto p-6 space-y-2">
        <h2 className="font-bold">Admin login</h2>
        <input type="password" className="w-full border rounded px-3 py-2" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Password" />
        <button className="w-full bg-slate-900 text-white py-2 rounded" onClick={load}>Enter</button>
        {err && <p className="text-red-600 text-sm">{err}</p>}
      </div>
    );
  }

  return (
    <div className="p-4 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-bold text-xl">Trips</h2>
        <button className="text-sm underline" onClick={() => { sessionStorage.removeItem("adminpw"); setAuthed(false); setPw(""); }}>Log out</button>
      </div>
      {err && <p className="text-red-600 text-sm mb-2">{err}</p>}
      <div className="space-y-3">
        {trips.map((t) => (
          <div key={t.id} className="bg-white border rounded-xl p-4">
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <p className="font-mono text-sm">{t.id}</p>
                <p className="text-xs text-slate-500">{new Date(t.createdAt).toLocaleString()}</p>
              </div>
              <span className="px-2 py-1 text-xs rounded bg-slate-900 text-white self-start">{t.state}</span>
            </div>
            <p className="text-sm mt-1">{t.customer.name} · {t.customer.email}{t.customer.phone ? ` · ${t.customer.phone}` : ""}</p>
            <p className="text-sm">{t.origin.address} → {t.destination.address}</p>
            <p className="text-sm">{t.distanceKm.toFixed(2)} km · {Math.round(t.etaMin)} min · {fmtMoney(t.fare.total, t.fare.currency)}</p>
            <p className="text-sm">Payment: {t.payment.method} ({t.payment.timing}) — <i>{t.payment.status}</i>{t.mode === "SCHEDULED" ? ` · scheduled ${new Date(t.scheduledAt).toLocaleString()}` : ""}</p>

            <div className="mt-2 flex flex-wrap gap-2 text-sm">
              {t.payment.hasReceipt && (
                <button className="px-2 py-1 border rounded" onClick={async () => {
                  const r = await api.admin.receipt(pw, t.id); setReceipt(r.receiptBase64);
                }}>View receipt</button>
              )}
              {t.payment.method === "zelle" && t.payment.status === "pending_verification" && (
                <button className="px-2 py-1 bg-green-600 text-white rounded" onClick={() => act(() => api.admin.verifyZelle(pw, t.id))}>Verify Zelle</button>
              )}
              {t.state === "CONFIRMED" && (
                <button className="px-2 py-1 bg-blue-600 text-white rounded" onClick={() => act(() => api.admin.setState(pw, t.id, "EN_ROUTE"))}>Mark EN_ROUTE</button>
              )}
              {t.state === "EN_ROUTE" && (
                <button className="px-2 py-1 bg-slate-800 text-white rounded" onClick={() => act(() => api.admin.setState(pw, t.id, "COMPLETED", t.payment.timing === "later"))}>Mark COMPLETED{t.payment.timing === "later" ? " + Paid" : ""}</button>
              )}
              {["PENDING_PAYMENT", "CONFIRMED", "EN_ROUTE"].includes(t.state) && (
                <button className="px-2 py-1 border border-red-400 text-red-600 rounded" onClick={() => act(() => api.admin.setState(pw, t.id, "CANCELLED"))}>Cancel</button>
              )}
            </div>
          </div>
        ))}
      </div>

      {receipt && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4" onClick={() => setReceipt(null)}>
          <img src={receipt} alt="receipt" className="max-h-[90vh] max-w-[90vw] rounded" />
        </div>
      )}
    </div>
  );
}
