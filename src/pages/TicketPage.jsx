import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { api } from "../lib/api.js";
import Ticket from "../components/Ticket.jsx";
import ZellePayBlock from "../components/ZellePayBlock.jsx";

export default function TicketPage() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const [trip, setTrip] = useState(null);
  const [config, setConfig] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const t = await api.getTrip(id);
        if (mounted) setTrip(t);
      } catch (e) { if (mounted) setErr(e.message); }
    }
    load();
    api.config().then((c) => mounted && setConfig(c)).catch(() => {});
    const interval = setInterval(load, 5000);
    return () => { mounted = false; clearInterval(interval); };
  }, [id]);

  async function refreshTrip() {
    try {
      const t = await api.getTrip(id);
      setTrip(t);
    } catch (e) { /* polling will recover */ }
  }

  if (err) return <div className="p-6 text-red-600">{err}</div>;
  if (!trip) return <div className="p-6">Loading...</div>;

  return (
    <div className="p-4">
      {sp.get("paid") === "1" && (
        <div className="max-w-xl mx-auto mb-3 bg-green-50 border border-green-200 text-green-800 rounded p-3 text-sm">
          Payment received. Confirmation emailed.
        </div>
      )}
      {sp.get("canceled") === "1" && (
        <div className="max-w-xl mx-auto mb-3 bg-red-50 border border-red-200 text-red-800 rounded p-3 text-sm">
          Payment canceled. You can retry from your booking.
        </div>
      )}
      <Ticket trip={trip} tiers={config?.vehicleTiers} />
      <div className="mt-3">
        <ZellePayBlock trip={trip} config={config} onReceiptUploaded={refreshTrip} />
      </div>
    </div>
  );
}
