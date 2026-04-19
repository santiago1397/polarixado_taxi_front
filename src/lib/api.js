const BASE = import.meta.env.VITE_API_URL || "http://localhost:4000/api";

async function req(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
    ...opts,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  config: () => req("/config"),
  createTrip: (data) => req("/trips", { method: "POST", body: JSON.stringify(data) }),
  getTrip: (id) => req(`/trips/${id}`),
  uploadReceipt: (id, receiptBase64) =>
    req(`/trips/${id}/receipt`, { method: "POST", body: JSON.stringify({ receiptBase64 }) }),
  stripeCheckout: (tripId) =>
    req("/payments/stripe/checkout", { method: "POST", body: JSON.stringify({ tripId }) }),
  admin: {
    list: (pw) => req("/admin/trips", { headers: { "x-admin-password": pw } }),
    receipt: (pw, id) => req(`/admin/trips/${id}/receipt`, { headers: { "x-admin-password": pw } }),
    verifyZelle: (pw, id) =>
      req(`/admin/trips/${id}/verify-zelle`, { method: "POST", headers: { "x-admin-password": pw } }),
    setState: (pw, id, to, markPaid = false) =>
      req(`/admin/trips/${id}/state`, {
        method: "POST",
        headers: { "x-admin-password": pw },
        body: JSON.stringify({ to, markPaid }),
      }),
  },
};
