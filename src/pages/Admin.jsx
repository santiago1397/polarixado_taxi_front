import { useEffect, useState } from "react";
import { api } from "../lib/api.js";
import { fmtMoney } from "../lib/fare.js";

export default function Admin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [currentAdmin, setCurrentAdmin] = useState(null);
  const [trips, setTrips] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [err, setErr] = useState("");
  const [receipt, setReceipt] = useState(null);
  const [showAdminForm, setShowAdminForm] = useState(false);
  const [adminForm, setAdminForm] = useState({ email: "", password: "", name: "", role: "ADMIN" });
  const [adminTab, setAdminTab] = useState("trips");
  const [tripFilter, setTripFilter] = useState("active"); // "all" | "active" | "deals" | "ended"
  const [deals, setDeals] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [showDriverForm, setShowDriverForm] = useState(false);
  const [editingDriver, setEditingDriver] = useState(null);
  const [driverForm, setDriverForm] = useState({ name: "", phone: "", email: "", vehicleMake: "", vehicleColor: "", vehiclePlate: "", vehicleYear: "" });
  const [showDealForm, setShowDealForm] = useState(false);
  const [editingDeal, setEditingDeal] = useState(null);
  const [dealForm, setDealForm] = useState({
    title: "", description: "", imageUrl: "",
    destination: "", destLat: "", destLng: "",
    price: "", passengerCount: "", departureAt: "", returnAt: "",
    vehicleType: "UBER_XL",
  });

  useEffect(() => {
    api.admin.me().then(setCurrentAdmin).catch(() => {});
  }, []);

  useEffect(() => {
    if (currentAdmin) load();
  }, [currentAdmin]);

  async function load() {
    try {
      const [tripList, adminList, dealList, driverList] = await Promise.all([
        api.admin.list(),
        currentAdmin?.role === "SUPER_ADMIN" ? api.admin.listAdmins() : [],
        api.deals.list(),
        currentAdmin?.role === "SUPER_ADMIN" ? api.admin.listDrivers() : [],
      ]);
      setTrips(tripList);
      setAdmins(adminList);
      setDeals(dealList);
      setDrivers(driverList);
      setErr("");
    } catch (e) {
      setErr(e.message);
    }
  }

  async function handleSaveDeal() {
    const data = {
      ...dealForm,
      price: Number(dealForm.price),
      passengerCount: Number(dealForm.passengerCount),
      destLat: Number(dealForm.destLat),
      destLng: Number(dealForm.destLng),
      departureAt: new Date(dealForm.departureAt).toISOString(),
      returnAt: new Date(dealForm.returnAt).toISOString(),
    };
    try {
      if (editingDeal) {
        await api.deals.update(editingDeal.id, data);
      } else {
        await api.deals.create(data);
      }
      setShowDealForm(false);
      setEditingDeal(null);
      setDealForm({ title: "", description: "", imageUrl: "", destination: "", destLat: "", destLng: "", price: "", passengerCount: "", departureAt: "", returnAt: "", vehicleType: "UBER_XL" });
      await load();
    } catch (e) { setErr(e.message); }
  }

  async function handleDeleteDeal(id) {
    if (!confirm("Deactivate this deal?")) return;
    try { await api.deals.delete(id); await load(); } catch (e) { setErr(e.message); }
  }

  function openEditDeal(deal) {
    setEditingDeal(deal);
    setDealForm({
      title: deal.title,
      description: deal.description || "",
      imageUrl: deal.imageUrl || "",
      destination: deal.destination,
      destLat: deal.destLat.toString(),
      destLng: deal.destLng.toString(),
      price: deal.price.toString(),
      passengerCount: deal.passengerCount.toString(),
      departureAt: deal.departureAt.slice(0, 16),
      returnAt: deal.returnAt.slice(0, 16),
      vehicleType: deal.vehicleType,
    });
    setShowDealForm(true);
  }

  async function act(fn) {
    try { await fn(); await load(); } catch (e) { setErr(e.message); }
  }

  async function handleLogin() {
    try {
      const admin = await api.admin.login(email, password);
      setCurrentAdmin(admin);
      setEmail("");
      setPassword("");
      setErr("");
    } catch (e) {
      setErr(e.message);
    }
  }

  async function handleLogout() {
    await api.admin.logout();
    setCurrentAdmin(null);
    setTrips([]);
    setAdmins([]);
  }

  async function handleCreateAdmin() {
    await api.admin.createAdmin(adminForm);
    setAdminForm({ email: "", password: "", name: "", role: "ADMIN" });
    setShowAdminForm(false);
  }

  async function handleDeleteAdmin(id) {
    if (!confirm("Delete this admin?")) return;
    await api.admin.deleteAdmin(id);
  }

  async function handleSaveDriver() {
    const data = {
      ...driverForm,
      email: driverForm.email || null,
      vehicleYear: driverForm.vehicleYear ? Number(driverForm.vehicleYear) : null,
    };
    try {
      if (editingDriver) {
        await api.admin.updateDriver(editingDriver.id, data);
      } else {
        await api.admin.createDriver(data);
      }
      setShowDriverForm(false);
      setEditingDriver(null);
      setDriverForm({ name: "", phone: "", email: "", vehicleMake: "", vehicleColor: "", vehiclePlate: "", vehicleYear: "" });
      await load();
    } catch (e) { setErr(e.message); }
  }

  async function handleDeleteDriver(id) {
    if (!confirm("Delete this driver?")) return;
    await api.admin.deleteDriver(id);
  }

  function openEditDriver(driver) {
    setEditingDriver(driver);
    setDriverForm({
      name: driver.name,
      phone: driver.phone,
      email: driver.email || "",
      vehicleMake: driver.vehicleMake,
      vehicleColor: driver.vehicleColor,
      vehiclePlate: driver.vehiclePlate,
      vehicleYear: driver.vehicleYear?.toString() || "",
    });
    setShowDriverForm(true);
  }

  if (!currentAdmin) {
    return (
      <div className="max-w-sm mx-auto p-6 space-y-2">
        <h2 className="font-bold">Admin login</h2>
        <input type="email" className="w-full border rounded px-3 py-2" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@example.com" />
        <input type="password" className="w-full border rounded px-3 py-2" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" onKeyDown={(e) => e.key === "Enter" && handleLogin()} />
        <button className="w-full bg-slate-900 text-white py-2 rounded" onClick={handleLogin}>Enter</button>
        {err && <p className="text-red-600 text-sm">{err}</p>}
      </div>
    );
  }

  return (
    <div className="p-4 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h2 className="font-bold text-xl">Admin</h2>
          <p className="text-sm text-slate-500">{currentAdmin.name} ({currentAdmin.role})</p>
        </div>
        <div className="flex gap-2">
          {currentAdmin.role === "SUPER_ADMIN" && (
            <button className="text-sm underline" onClick={() => setShowAdminForm(true)}>Add admin</button>
          )}
          <button className="text-sm underline" onClick={handleLogout}>Log out</button>
        </div>
      </div>

      <div className="flex gap-1 mb-4 border-b">
        <button
          onClick={() => setAdminTab("trips")}
          className={`px-4 py-2 text-sm font-medium border-b-2 ${adminTab === "trips" ? "border-amber-500 text-amber-600" : "border-transparent text-slate-500"}`}
        >
          Trips
        </button>
        <button
          onClick={() => setAdminTab("deals")}
          className={`px-4 py-2 text-sm font-medium border-b-2 ${adminTab === "deals" ? "border-amber-500 text-amber-600" : "border-transparent text-slate-500"}`}
        >
          Deals
        </button>
        {currentAdmin.role === "SUPER_ADMIN" && (
          <>
            <button
              onClick={() => setAdminTab("drivers")}
              className={`px-4 py-2 text-sm font-medium border-b-2 ${adminTab === "drivers" ? "border-amber-500 text-amber-600" : "border-transparent text-slate-500"}`}
            >
              Drivers
            </button>
            <button
              onClick={() => setAdminTab("admins")}
              className={`px-4 py-2 text-sm font-medium border-b-2 ${adminTab === "admins" ? "border-amber-500 text-amber-600" : "border-transparent text-slate-500"}`}
            >
              Admins
            </button>
          </>
        )}
      </div>

      {adminTab === "deals" && (
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="font-bold">Trip Packages</h3>
            <button
              className="px-3 py-1.5 bg-amber-500 text-white text-sm rounded-lg font-medium"
              onClick={() => { setEditingDeal(null); setDealForm({ title: "", description: "", imageUrl: "", destination: "", destLat: "", destLng: "", price: "", passengerCount: "", departureAt: "", returnAt: "", vehicleType: "UBER_XL" }); setShowDealForm(true); }}
            >
              + New Deal
            </button>
          </div>

          {deals.length === 0 && <p className="text-slate-400 text-sm">No deals yet.</p>}

          {deals.map((deal) => (
            <div key={deal.id} className="bg-white border rounded-xl p-4">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <p className="font-semibold">{deal.title}</p>
                  <p className="text-xs text-slate-500">{deal.destination}</p>
                  <p className="text-sm mt-1">${deal.price} · {deal.passengerCount} passengers</p>
                  <p className="text-xs text-slate-400">
                    Depart: {new Date(deal.departureAt).toLocaleString()} · Return: {new Date(deal.returnAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button className="text-xs underline" onClick={() => openEditDeal(deal)}>Edit</button>
                  <button className="text-xs text-red-600 underline" onClick={() => handleDeleteDeal(deal.id)}>Deactivate</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showDealForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md space-y-3 max-h-[90vh] overflow-auto">
            <h3 className="font-bold text-lg">{editingDeal ? "Edit Deal" : "New Deal"}</h3>
            <input className="w-full border rounded px-3 py-2 text-sm" placeholder="Title" value={dealForm.title} onChange={(e) => setDealForm(f => ({ ...f, title: e.target.value }))} />
            <textarea className="w-full border rounded px-3 py-2 text-sm" placeholder="Description (optional)" value={dealForm.description} onChange={(e) => setDealForm(f => ({ ...f, description: e.target.value }))} rows={2} />
            <input className="w-full border rounded px-3 py-2 text-sm" placeholder="Image URL" value={dealForm.imageUrl} onChange={(e) => setDealForm(f => ({ ...f, imageUrl: e.target.value }))} />
            <input className="w-full border rounded px-3 py-2 text-sm" placeholder="Destination address" value={dealForm.destination} onChange={(e) => setDealForm(f => ({ ...f, destination: e.target.value }))} />
            <div className="grid grid-cols-2 gap-2">
              <input className="w-full border rounded px-3 py-2 text-sm" placeholder="Dest lat" value={dealForm.destLat} onChange={(e) => setDealForm(f => ({ ...f, destLat: e.target.value }))} />
              <input className="w-full border rounded px-3 py-2 text-sm" placeholder="Dest lng" value={dealForm.destLng} onChange={(e) => setDealForm(f => ({ ...f, destLng: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input className="w-full border rounded px-3 py-2 text-sm" placeholder="Price ($)" type="number" value={dealForm.price} onChange={(e) => setDealForm(f => ({ ...f, price: e.target.value }))} />
              <input className="w-full border rounded px-3 py-2 text-sm" placeholder="Passengers" type="number" value={dealForm.passengerCount} onChange={(e) => setDealForm(f => ({ ...f, passengerCount: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input className="w-full border rounded px-3 py-2 text-sm" type="datetime-local" value={dealForm.departureAt} onChange={(e) => setDealForm(f => ({ ...f, departureAt: e.target.value }))} />
              <input className="w-full border rounded px-3 py-2 text-sm" type="datetime-local" value={dealForm.returnAt} onChange={(e) => setDealForm(f => ({ ...f, returnAt: e.target.value }))} />
            </div>
            <select className="w-full border rounded px-3 py-2 text-sm" value={dealForm.vehicleType} onChange={(e) => setDealForm(f => ({ ...f, vehicleType: e.target.value }))}>
              <option value="UBER_XL">Uber XL (up to 6)</option>
              <option value="UBER_X">Uber X (up to 4)</option>
            </select>
            <div className="flex gap-2 pt-2">
              <button className="flex-1 bg-amber-500 text-white py-2 rounded font-semibold" onClick={handleSaveDeal}>
                {editingDeal ? "Save Changes" : "Create Deal"}
              </button>
              <button className="px-4 py-2 border rounded" onClick={() => { setShowDealForm(false); setEditingDeal(null); }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {adminTab === "drivers" && (
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="font-bold">Drivers</h3>
            <button
              className="px-3 py-1.5 bg-amber-500 text-white text-sm rounded-lg font-medium"
              onClick={() => { setEditingDriver(null); setDriverForm({ name: "", phone: "", email: "", vehicleMake: "", vehicleColor: "", vehiclePlate: "", vehicleYear: "" }); setShowDriverForm(true); }}
            >
              + New Driver
            </button>
          </div>

          {drivers.length === 0 && <p className="text-slate-400 text-sm">No drivers yet.</p>}

          {drivers.map((d) => (
            <div key={d.id} className="bg-white border rounded-xl p-4">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <p className="font-semibold">{d.name}</p>
                  <p className="text-xs text-slate-500">{d.phone}{d.email ? ` · ${d.email}` : ""}</p>
                  <p className="text-sm mt-1">🚗 {d.vehicleMake} · {d.vehicleColor} · {d.vehiclePlate}{d.vehicleYear ? ` · ${d.vehicleYear}` : ""}</p>
                </div>
                <div className="flex gap-2">
                  <button className="text-xs underline" onClick={() => openEditDriver(d)}>Edit</button>
                  <button className="text-xs text-red-600 underline" onClick={() => handleDeleteDriver(d.id)}>Delete</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showDriverForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md space-y-3">
            <h3 className="font-bold text-lg">{editingDriver ? "Edit Driver" : "New Driver"}</h3>
            <input className="w-full border rounded px-3 py-2 text-sm" placeholder="Name" value={driverForm.name} onChange={(e) => setDriverForm(f => ({ ...f, name: e.target.value }))} />
            <input className="w-full border rounded px-3 py-2 text-sm" placeholder="Phone" type="tel" value={driverForm.phone} onChange={(e) => setDriverForm(f => ({ ...f, phone: e.target.value }))} />
            <input className="w-full border rounded px-3 py-2 text-sm" placeholder="Email (optional)" type="email" value={driverForm.email} onChange={(e) => setDriverForm(f => ({ ...f, email: e.target.value }))} />
            <input className="w-full border rounded px-3 py-2 text-sm" placeholder="Vehicle make (e.g. Toyota Camry)" value={driverForm.vehicleMake} onChange={(e) => setDriverForm(f => ({ ...f, vehicleMake: e.target.value }))} />
            <input className="w-full border rounded px-3 py-2 text-sm" placeholder="Vehicle color" value={driverForm.vehicleColor} onChange={(e) => setDriverForm(f => ({ ...f, vehicleColor: e.target.value }))} />
            <input className="w-full border rounded px-3 py-2 text-sm" placeholder="License plate (e.g. NJ T45-XPQ)" value={driverForm.vehiclePlate} onChange={(e) => setDriverForm(f => ({ ...f, vehiclePlate: e.target.value }))} />
            <input className="w-full border rounded px-3 py-2 text-sm" placeholder="Vehicle year (optional)" type="number" value={driverForm.vehicleYear} onChange={(e) => setDriverForm(f => ({ ...f, vehicleYear: e.target.value }))} />
            <div className="flex gap-2 pt-2">
              <button className="flex-1 bg-amber-500 text-white py-2 rounded font-semibold" onClick={handleSaveDriver}>
                {editingDriver ? "Save Changes" : "Create Driver"}
              </button>
              <button className="px-4 py-2 border rounded" onClick={() => { setShowDriverForm(false); setEditingDriver(null); }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {adminTab === "admins" && (
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="font-bold">Admins & Accounts</h3>
            <button
              className="px-3 py-1.5 bg-amber-500 text-white text-sm rounded-lg font-medium"
              onClick={() => { setAdminForm({ email: "", password: "", name: "", role: "ADMIN" }); setShowAdminForm(true); }}
            >
              + New Admin
            </button>
          </div>

          {admins.length === 0 && <p className="text-slate-400 text-sm">No admins yet.</p>}

          {admins.map((a) => (
            <div key={a.id} className="bg-white border rounded-xl p-4">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <p className="font-semibold">{a.name}</p>
                  <p className="text-xs text-slate-500">{a.email}</p>
                  <p className="text-sm mt-1">Role: <span className="font-medium">{a.role}</span></p>
                </div>
                <button className="text-xs text-red-600 underline" onClick={() => handleDeleteAdmin(a.id)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showAdminForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md space-y-3">
            <h3 className="font-bold text-lg">New Admin</h3>
            <input type="email" className="w-full border rounded px-3 py-2" value={adminForm.email} onChange={(e) => setAdminForm(f => ({ ...f, email: e.target.value }))} placeholder="Email" />
            <input type="password" className="w-full border rounded px-3 py-2" value={adminForm.password} onChange={(e) => setAdminForm(f => ({ ...f, password: e.target.value }))} placeholder="Password" />
            <input type="text" className="w-full border rounded px-3 py-2" value={adminForm.name} onChange={(e) => setAdminForm(f => ({ ...f, name: e.target.value }))} placeholder="Name (optional)" />
            <select className="w-full border rounded px-3 py-2" value={adminForm.role} onChange={(e) => setAdminForm(f => ({ ...f, role: e.target.value }))}>
              <option value="ADMIN">Admin</option>
              <option value="SUPER_ADMIN">Super Admin</option>
            </select>
            <div className="flex gap-2 pt-2">
              <button className="flex-1 bg-amber-500 text-white py-2 rounded font-semibold" onClick={handleCreateAdmin}>Create</button>
              <button className="px-4 py-2 border rounded" onClick={() => setShowAdminForm(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {adminTab === "trips" && (
        <div>
          {err && <p className="text-red-600 text-sm mb-2">{err}</p>}

          <div className="flex gap-2 mb-4 flex-wrap">
            {[
              { key: "all", label: "All" },
              { key: "active", label: "Active" },
              { key: "deals", label: "Deals" },
              { key: "ended", label: "Ended" },
            ].map(f => (
              <button
                key={f.key}
                onClick={() => setTripFilter(f.key)}
                className={`px-3 py-1 text-sm rounded-full border ${tripFilter === f.key ? "bg-slate-900 text-white" : "bg-white text-slate-600"}`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {trips
              .filter(t => {
                if (tripFilter === "active") return !["COMPLETED", "CANCELLED"].includes(t.state);
                if (tripFilter === "ended") return ["COMPLETED", "CANCELLED"].includes(t.state);
                if (tripFilter === "deals") return !!t.groupId;
                return true;
              })
              .map((t) => (
                <div key={t.id} className="bg-white border rounded-xl p-4">
                  <div className="flex flex-wrap justify-between gap-2">
                    <div>
                      <div className="flex gap-2 items-center">
                        <p className="font-mono text-sm">{t.id}</p>
                        {t.groupId && <span className="px-1.5 py-0.5 text-xs rounded bg-purple-100 text-purple-700 font-medium">Deal · {t.groupId}</span>}
                      </div>
                      <p className="text-xs text-slate-500">{new Date(t.createdAt).toLocaleString()}</p>
                    </div>
                    <span className="px-2 py-1 text-xs rounded bg-slate-900 text-white self-start">{t.state}</span>
                  </div>
                  <p className="text-sm mt-1">{t.customerName} · {t.customerEmail}{t.customerPhone ? ` · ${t.customerPhone}` : ""}</p>
                  <p className="text-sm">{t.originAddress} → {t.destAddress}</p>
                  <p className="text-sm">{t.distanceKm.toFixed(2)} km · {Math.round(t.etaMin)} min · {fmtMoney(t.fareTotal, t.fareCurrency)}</p>
                  <p className="text-sm">Payment: {t.paymentMethod} ({t.paymentTiming}) — <i>{t.paymentStatus}</i>{t.mode === "SCHEDULED" ? ` · scheduled ${new Date(t.scheduledAt).toLocaleString()}` : ""}</p>
                  {t.driver && <p className="text-sm text-slate-600">Driver: {t.driver.name} · {t.driver.vehiclePlate}</p>}
                  <div className="mt-2 flex flex-wrap gap-2 text-sm">
                    {t.receiptBase64 && (
                      <button className="px-2 py-1 border rounded" onClick={async () => { const r = await api.admin.receipt(t.id); setReceipt(r.receiptBase64); }}>View receipt</button>
                    )}
                    {t.paymentMethod === "ZELLE" && t.paymentStatus === "PENDING_VERIFICATION" && (
                      <button className="px-2 py-1 bg-green-600 text-white rounded" onClick={() => act(() => api.admin.verifyZelle(t.id))}>Verify Zelle</button>
                    )}
                    {t.state === "CONFIRMED" && (
                      <button className="px-2 py-1 bg-blue-600 text-white rounded" onClick={() => act(() => api.admin.setState(t.id, "EN_ROUTE"))}>Mark EN_ROUTE</button>
                    )}
                    {t.state === "EN_ROUTE" && (
                      <button className="px-2 py-1 bg-slate-800 text-white rounded" onClick={() => act(() => api.admin.setState(t.id, "COMPLETED", t.paymentTiming === "LATER"))}>Mark COMPLETED{t.paymentTiming === "LATER" ? " + Paid" : ""}</button>
                    )}
                    {["PENDING_PAYMENT", "CONFIRMED", "EN_ROUTE"].includes(t.state) && (
                      <button className="px-2 py-1 border border-red-400 text-red-600 rounded" onClick={() => act(() => api.admin.setState(t.id, "CANCELLED"))}>Cancel</button>
                    )}
                    {currentAdmin.role === "SUPER_ADMIN" && (
                      <select
                        className="border rounded px-2 py-1 text-sm"
                        value={t.driverId || ""}
                        onChange={async (e) => { await act(() => api.admin.assignDriver(t.id, e.target.value || null)); }}
                      >
                        <option value="">— No driver —</option>
                        {drivers.map(d => (
                          <option key={d.id} value={d.id}>{d.name} · {d.vehiclePlate}</option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {receipt && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4" onClick={() => setReceipt(null)}>
          <img src={receipt} alt="receipt" className="max-h-[90vh] max-w-[90vw] rounded" />
        </div>
      )}
    </div>
  );
}