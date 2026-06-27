const BASE = import.meta.env.VITE_API_URL || "/api";
const TOKEN_KEY = "admin_token";

export function getAdminToken() {
  try { return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY) || ""; }
  catch { return ""; }
}
export function setAdminToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {}
}

async function req(path, opts = {}) {
  const token = getAdminToken();
  const authHeader = token ? { Authorization: `Bearer ${token}` } : {};
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...authHeader, ...(opts.headers || {}) },
    credentials: "include",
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
  deals: {
    list: () => req("/deals"),
    get: (id) => req(`/deals/${id}`),
    create: (data) => req("/deals", { method: "POST", body: JSON.stringify(data) }),
    update: (id, data) => req(`/deals/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    delete: (id) => req(`/deals/${id}`, { method: "DELETE" }),
    book: (id, data) => req(`/deals/${id}/book`, { method: "POST", body: JSON.stringify(data) }),
  },
  admin: {
    login: async (email, password) => {
      const data = await req("/admin/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
      if (data?.token) setAdminToken(data.token);
      return data;
    },
    logout: async () => {
      try { return await req("/admin/auth/logout", { method: "POST" }); }
      finally { setAdminToken(""); }
    },
    me: () => req("/admin/auth/me"),
    list: () => req("/admin/trips"),
    receipt: (id) => req(`/admin/trips/${id}/receipt`),
    verifyZelle: (id) => req(`/admin/trips/${id}/verify-zelle`, { method: "POST" }),
    setState: (id, to, markPaid = false) => req(`/admin/trips/${id}/state`, { method: "POST", body: JSON.stringify({ to, markPaid }) }),
    listAdmins: () => req("/admin/admins"),
    createAdmin: (data) => req("/admin/admins", { method: "POST", body: JSON.stringify(data) }),
    updateAdmin: (id, data) => req(`/admin/admins/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    deleteAdmin: (id) => req(`/admin/admins/${id}`, { method: "DELETE" }),
    listDrivers: () => req("/admin/drivers"),
    createDriver: (data) => req("/admin/drivers", { method: "POST", body: JSON.stringify(data) }),
    updateDriver: (id, data) => req(`/admin/drivers/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    deleteDriver: (id) => req(`/admin/drivers/${id}`, { method: "DELETE" }),
    assignDriver: (tripId, driverId) => req(`/admin/trips/${tripId}/driver`, { method: "PATCH", body: JSON.stringify({ driverId }) }),
    getConfig: () => req("/admin/config"),
    updateConfig: (data) => req("/admin/config", { method: "PUT", body: JSON.stringify(data) }),
  },
};