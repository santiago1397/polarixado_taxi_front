import { useEffect, useState } from "react";
import { api, setAdminToken } from "../lib/api.js";
import { fmtMoney, TIER_ORDER } from "../lib/fare.js";
import { VehicleIcon } from "../lib/tierIcons.jsx";
import PricingTab from "../components/PricingTab.jsx";
import TollsTab from "../components/TollsTab.jsx";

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
  const [tiersConfig, setTiersConfig] = useState(null);
  const [tiersDraft, setTiersDraft] = useState(null);
  const [tiersSaving, setTiersSaving] = useState(false);
  const [tiersMsg, setTiersMsg] = useState("");
  const [whatsapp, setWhatsapp] = useState({ whatsappEnabled: false, whatsappRecipientPhone: "", whatsappRecipientName: "" });
  const [whatsappSaving, setWhatsappSaving] = useState(false);
  const [whatsappMsg, setWhatsappMsg] = useState("");
  const [showDealForm, setShowDealForm] = useState(false);
  const [editingDeal, setEditingDeal] = useState(null);
  const [dealForm, setDealForm] = useState({
    title: "", description: "", imageUrl: "",
    destination: "", destLat: "", destLng: "",
    price: "", passengerCount: "", departureAt: "", returnAt: "",
    vehicleType: "UBER_XL",
  });

  useEffect(() => {
    api.admin.me().then(setCurrentAdmin).catch(() => { setAdminToken(""); });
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
      if (currentAdmin?.role === "SUPER_ADMIN") {
        const cfg = await api.admin.getConfig();
        setTiersConfig(cfg);
        setTiersDraft(JSON.parse(JSON.stringify(cfg.vehicleTiers)));
        setWhatsapp({
          whatsappEnabled: cfg.whatsappEnabled ?? false,
          whatsappRecipientPhone: cfg.whatsappRecipientPhone || "",
          whatsappRecipientName: cfg.whatsappRecipientName || "",
        });
      }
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

  function updateTierField(key, field, value) {
    setTiersDraft((d) => ({ ...d, [key]: { ...d[key], [field]: value } }));
  }

  async function handleSaveWhatsapp() {
    const phone = whatsapp.whatsappRecipientPhone.trim();
    if (phone && !/^\+[1-9]\d{7,14}$/.test(phone)) {
      setWhatsappMsg("Phone must be E.164 format — e.g. +12015551234");
      return;
    }
    setWhatsappSaving(true);
    setWhatsappMsg("");
    try {
      const updated = await api.admin.updateConfig({
        whatsappEnabled: whatsapp.whatsappEnabled,
        whatsappRecipientPhone: phone,
        whatsappRecipientName: whatsapp.whatsappRecipientName.trim(),
      });
      setWhatsapp({
        whatsappEnabled: updated.whatsappEnabled ?? false,
        whatsappRecipientPhone: updated.whatsappRecipientPhone || "",
        whatsappRecipientName: updated.whatsappRecipientName || "",
      });
      setWhatsappMsg("Saved.");
    } catch (e) {
      setWhatsappMsg(e.message);
    } finally {
      setWhatsappSaving(false);
    }
  }

  async function handleSaveTiers() {
    setTiersSaving(true);
    setTiersMsg("");
    try {
      const sanitized = {};
      for (const key of TIER_ORDER) {
        const t = tiersDraft[key];
        sanitized[key] = {
          label: t.label,
          bagType: t.bagType,
          seats: Number(t.seats),
          bags: Number(t.bags),
          // Preserve the bands from the loaded config; band editing lives in the Pricing tab.
          bands: (tiersConfig?.vehicleTiers?.[key]?.bands || t.bands || []).map((b) => ({
            maxMiles: b.maxMiles,
            base: Number(b.base),
            perMile: Number(b.perMile),
          })),
        };
      }
      const updated = await api.admin.updateConfig({ vehicleTiers: sanitized });
      setTiersConfig(updated);
      setTiersDraft(JSON.parse(JSON.stringify(updated.vehicleTiers)));
      setTiersMsg("Saved.");
    } catch (e) {
      setTiersMsg(e.message);
    } finally {
      setTiersSaving(false);
    }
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
    <div className="p-3 sm:p-4 max-w-6xl mx-auto">
      <div className="flex items-start justify-between gap-2 mb-3 flex-wrap">
        <div className="min-w-0">
          <h2 className="font-bold text-xl">Admin</h2>
          <p className="text-sm text-slate-500 break-words">{currentAdmin.name} ({currentAdmin.role})</p>
        </div>
        <div className="flex gap-3 shrink-0">
          {currentAdmin.role === "SUPER_ADMIN" && (
            <button className="text-sm underline" onClick={() => setShowAdminForm(true)}>Add admin</button>
          )}
          <button className="text-sm underline" onClick={handleLogout}>Log out</button>
        </div>
      </div>

      <div className="flex gap-1 mb-4 border-b overflow-x-auto -mx-3 px-3 sm:mx-0 sm:px-0 scrollbar-thin">
        <button
          onClick={() => setAdminTab("trips")}
          className={`px-3 sm:px-4 py-2 text-sm font-medium border-b-2 whitespace-nowrap shrink-0 ${adminTab === "trips" ? "border-amber-500 text-amber-600" : "border-transparent text-slate-500"}`}
        >
          Trips
        </button>
        <button
          onClick={() => setAdminTab("deals")}
          className={`px-3 sm:px-4 py-2 text-sm font-medium border-b-2 whitespace-nowrap shrink-0 ${adminTab === "deals" ? "border-amber-500 text-amber-600" : "border-transparent text-slate-500"}`}
        >
          Deals
        </button>
        {currentAdmin.role === "SUPER_ADMIN" && (
          <>
            <button
              onClick={() => setAdminTab("drivers")}
              className={`px-3 sm:px-4 py-2 text-sm font-medium border-b-2 whitespace-nowrap shrink-0 ${adminTab === "drivers" ? "border-amber-500 text-amber-600" : "border-transparent text-slate-500"}`}
            >
              Drivers
            </button>
            <button
              onClick={() => setAdminTab("admins")}
              className={`px-3 sm:px-4 py-2 text-sm font-medium border-b-2 whitespace-nowrap shrink-0 ${adminTab === "admins" ? "border-amber-500 text-amber-600" : "border-transparent text-slate-500"}`}
            >
              Admins
            </button>
            <button
              onClick={() => setAdminTab("tiers")}
              className={`px-3 sm:px-4 py-2 text-sm font-medium border-b-2 whitespace-nowrap shrink-0 ${adminTab === "tiers" ? "border-amber-500 text-amber-600" : "border-transparent text-slate-500"}`}
            >
              Vehicle Tiers
            </button>
            <button
              onClick={() => setAdminTab("pricing")}
              className={`px-3 sm:px-4 py-2 text-sm font-medium border-b-2 whitespace-nowrap shrink-0 ${adminTab === "pricing" ? "border-amber-500 text-amber-600" : "border-transparent text-slate-500"}`}
            >
              Pricing
            </button>
            <button
              onClick={() => setAdminTab("tolls")}
              className={`px-3 sm:px-4 py-2 text-sm font-medium border-b-2 whitespace-nowrap shrink-0 ${adminTab === "tolls" ? "border-amber-500 text-amber-600" : "border-transparent text-slate-500"}`}
            >
              Tolls
            </button>
            <button
              onClick={() => setAdminTab("integrations")}
              className={`px-3 sm:px-4 py-2 text-sm font-medium border-b-2 whitespace-nowrap shrink-0 ${adminTab === "integrations" ? "border-amber-500 text-amber-600" : "border-transparent text-slate-500"}`}
            >
              Integrations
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
              <div className="flex justify-between items-start gap-2 flex-wrap">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold break-words">{deal.title}</p>
                  <p className="text-xs text-slate-500 break-words">{deal.destination}</p>
                  <p className="text-sm mt-1">${deal.price} · {deal.passengerCount} passengers</p>
                  <p className="text-xs text-slate-400 break-words">
                    Depart: {new Date(deal.departureAt).toLocaleString()} · Return: {new Date(deal.returnAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex gap-3 shrink-0">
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
              {TIER_ORDER.map((key) => {
                const t = tiersConfig?.vehicleTiers?.[key];
                return <option key={key} value={key}>{t?.label || key} (up to {t?.seats || "?"})</option>;
              })}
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
              <div className="flex justify-between items-start gap-2 flex-wrap">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold break-words">{d.name}</p>
                  <p className="text-xs text-slate-500 break-words">{d.phone}{d.email ? ` · ${d.email}` : ""}</p>
                  <p className="text-sm mt-1 break-words">🚗 {d.vehicleMake} · {d.vehicleColor} · {d.vehiclePlate}{d.vehicleYear ? ` · ${d.vehicleYear}` : ""}</p>
                </div>
                <div className="flex gap-3 shrink-0">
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
          <div className="bg-white rounded-xl p-6 w-full max-w-md space-y-3 max-h-[90vh] overflow-auto">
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
              <div className="flex justify-between items-start gap-2 flex-wrap">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold break-words">{a.name}</p>
                  <p className="text-xs text-slate-500 break-words">{a.email}</p>
                  <p className="text-sm mt-1">Role: <span className="font-medium">{a.role}</span></p>
                </div>
                <button className="text-xs text-red-600 underline shrink-0" onClick={() => handleDeleteAdmin(a.id)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showAdminForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md space-y-3 max-h-[90vh] overflow-auto">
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

      {adminTab === "tiers" && (
        <div className="space-y-3">
          <div className="flex justify-between items-center gap-2 flex-wrap">
            <h3 className="font-bold">Vehicle Tiers</h3>
            <button
              disabled={tiersSaving || !tiersDraft}
              onClick={handleSaveTiers}
              className="px-3 py-1.5 bg-amber-500 text-white text-sm rounded-lg font-medium disabled:opacity-50"
            >
              {tiersSaving ? "Saving..." : "Save Changes"}
            </button>
          </div>
          {tiersMsg && <p className={`text-sm ${tiersMsg === "Saved." ? "text-green-600" : "text-red-600"}`}>{tiersMsg}</p>}
          <p className="text-xs text-slate-500">Tier metadata (label, capacity, bag type). Distance bands, zone rates, airports, and time-of-day windows are edited in the <b>Pricing</b> tab. Currency: {tiersConfig?.currency || "USD"}.</p>

          {tiersDraft && TIER_ORDER.map((key) => {
            const t = tiersDraft[key];
            if (!t) return null;
            const bands = tiersConfig?.vehicleTiers?.[key]?.bands || t.bands || [];
            return (
              <div key={key} className="bg-white border rounded-xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  <VehicleIcon tierKey={key} className="w-6 h-6 text-slate-700" />
                  <p className="font-semibold">{t.label}</p>
                  <span className="text-xs text-slate-400">{key}</span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                  <label className="flex flex-col">
                    <span className="text-xs text-slate-500 mb-0.5">Label</span>
                    <input className="border rounded px-2 py-1"
                      value={t.label}
                      onChange={(e) => updateTierField(key, "label", e.target.value)} />
                  </label>
                  <label className="flex flex-col">
                    <span className="text-xs text-slate-500 mb-0.5">Passengers</span>
                    <input type="number" min="1" className="border rounded px-2 py-1"
                      value={t.seats}
                      onChange={(e) => updateTierField(key, "seats", e.target.value)} />
                  </label>
                  <label className="flex flex-col">
                    <span className="text-xs text-slate-500 mb-0.5">Bags</span>
                    <input type="number" min="0" className="border rounded px-2 py-1"
                      value={t.bags}
                      onChange={(e) => updateTierField(key, "bags", e.target.value)} />
                  </label>
                  <label className="flex flex-col">
                    <span className="text-xs text-slate-500 mb-0.5">Bag type</span>
                    <select className="border rounded px-2 py-1"
                      value={t.bagType}
                      onChange={(e) => updateTierField(key, "bagType", e.target.value)}>
                      <option value="carry_on">Carry-on</option>
                      <option value="large_bag">Large bag</option>
                    </select>
                  </label>
                </div>
                <details className="mt-3">
                  <summary className="text-xs text-slate-500 cursor-pointer">View {bands.length} band{bands.length === 1 ? "" : "s"} (read-only — edit in Pricing)</summary>
                  <div className="overflow-x-auto">
                  <table className="w-full text-xs mt-2 min-w-[18rem]">
                    <thead>
                      <tr className="text-slate-500 text-left">
                        <th className="py-1 pr-2">Max miles</th>
                        <th className="py-1 pr-2">Base</th>
                        <th className="py-1 pr-2">Per mile</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bands.map((b, i) => (
                        <tr key={i} className="border-t">
                          <td className="py-1 pr-2">{b.maxMiles === null ? "∞" : b.maxMiles}</td>
                          <td className="py-1 pr-2">${Number(b.base).toFixed(2)}</td>
                          <td className="py-1 pr-2">${Number(b.perMile).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                </details>
              </div>
            );
          })}
        </div>
      )}

      {adminTab === "pricing" && (
        <div className="space-y-3">
          <h3 className="font-bold">Pricing Rules</h3>
          <p className="text-xs text-slate-500">Banded distance rates per tier, airports/named places, zones, and time-of-day surcharge windows. All four sections are admin-editable; changes are persisted via PUT /api/admin/config.</p>
          <PricingTab config={tiersConfig} reload={load} />
        </div>
      )}

      {adminTab === "tolls" && (
        <div className="space-y-3">
          <h3 className="font-bold">Tolls</h3>
          <p className="text-xs text-slate-500">Toll locations are detected geometrically against each trip's Mapbox route. Edit fees, radii, anchors, or add new tolls. Changes persist via PUT /api/admin/config.</p>
          <TollsTab config={tiersConfig} reload={load} />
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
                      <div className="flex gap-2 items-center flex-wrap">
                        <p className="font-mono text-xs sm:text-sm break-all">{t.id}</p>
                        {t.groupId && <span className="px-1.5 py-0.5 text-xs rounded bg-purple-100 text-purple-700 font-medium">Deal · {t.groupId}</span>}
                      </div>
                      <p className="text-xs text-slate-500">{new Date(t.createdAt).toLocaleString()}</p>
                    </div>
                    <span className="px-2 py-1 text-xs rounded bg-slate-900 text-white self-start">{t.state}</span>
                  </div>
                  <p className="text-sm mt-1 break-words">{t.customerName} · {t.customerEmail}{t.customerPhone ? ` · ${t.customerPhone}` : ""}</p>
                  <p className="text-sm break-words">{t.originAddress} → {t.destAddress}</p>
                  <p className="text-sm">{t.distanceMiles.toFixed(2)} mi · {Math.round(t.etaMin)} min · {fmtMoney(t.fareTotal, t.fareCurrency)}</p>
                  <p className="text-sm">Payment: {t.paymentMethod} ({t.paymentTiming}) — <i>{t.paymentStatus}</i>{t.mode === "SCHEDULED" ? ` · scheduled ${new Date(t.scheduledAt).toLocaleString()}` : ""}</p>
                  {t.driver && <p className="text-sm text-slate-600">Driver: {t.driver.name} · {t.driver.vehiclePlate}</p>}
                  <div className="mt-2 flex flex-wrap gap-2 text-sm">
                    {t.receiptBase64 && (
                      <button className="px-2 py-1 border rounded" onClick={async () => { const r = await api.admin.receipt(t.id); setReceipt(r.receiptBase64); }}>View receipt</button>
                    )}
                    {String(t.paymentMethod || "").toLowerCase().startsWith("zelle") && t.paymentStatus === "pending_verification" && (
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
                        className="border rounded px-2 py-1 text-sm w-full sm:w-auto"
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

      {adminTab === "integrations" && (
        <div className="space-y-4 max-w-md">
          <div className="flex items-center justify-between">
            <h3 className="font-bold">WhatsApp Notifications</h3>
            <button
              disabled={whatsappSaving}
              onClick={handleSaveWhatsapp}
              className="px-3 py-1.5 bg-amber-500 text-white text-sm rounded-lg font-medium disabled:opacity-50"
            >
              {whatsappSaving ? "Saving..." : "Save"}
            </button>
          </div>
          {whatsappMsg && (
            <p className={`text-sm ${whatsappMsg === "Saved." ? "text-green-600" : "text-red-600"}`}>{whatsappMsg}</p>
          )}
          <p className="text-xs text-slate-500">
            Sends a WhatsApp message via Meta Cloud API when a trip is created. Credentials (Phone Number ID and Access Token) must be set in the server <code>.env</code> file.
          </p>

          <div className="bg-white border rounded-xl p-4 space-y-4">
            <label className="flex items-center gap-3 cursor-pointer">
              <div
                onClick={() => setWhatsapp(w => ({ ...w, whatsappEnabled: !w.whatsappEnabled }))}
                className={`relative w-10 h-6 rounded-full transition-colors ${whatsapp.whatsappEnabled ? "bg-green-500" : "bg-slate-300"}`}
              >
                <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${whatsapp.whatsappEnabled ? "translate-x-5" : "translate-x-1"}`} />
              </div>
              <span className="text-sm font-medium">{whatsapp.whatsappEnabled ? "Enabled" : "Disabled"}</span>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs text-slate-500">Recipient name <span className="text-slate-400">(used in message greeting)</span></span>
              <input
                className="border rounded px-3 py-2 text-sm"
                placeholder="e.g. Tio Nen"
                value={whatsapp.whatsappRecipientName}
                onChange={(e) => setWhatsapp(w => ({ ...w, whatsappRecipientName: e.target.value }))}
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs text-slate-500">Recipient phone <span className="text-slate-400">(E.164 format, e.g. +12015551234)</span></span>
              <input
                className="border rounded px-3 py-2 text-sm font-mono"
                placeholder="+12015551234"
                value={whatsapp.whatsappRecipientPhone}
                onChange={(e) => setWhatsapp(w => ({ ...w, whatsappRecipientPhone: e.target.value }))}
              />
            </label>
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