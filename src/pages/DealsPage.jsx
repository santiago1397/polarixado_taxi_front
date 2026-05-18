import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api.js";

const CATEGORY_ICONS = {
  Manhattan: "🏙️",
  Brooklyn: "🌉",
  Queens: "✈️",
  Bronx: "⚾",
  Airport: "✈️",
  Landmark: "🗽",
  Transit: "🚆",
  Venue: "🏟️",
  Shopping: "🛍️",
};

function getCategory(address) {
  if (!address) return "Landmark";
  if (/jfk|laGuardia|airport/i.test(address)) return "Airport";
  if (/penn station|grand central|port authority|transit/i.test(address)) return "Transit";
  if (/times square|world trade|ground zero/i.test(address)) return "Landmark";
  if (/msg|yankee|barclays|prudential|njpac/i.test(address)) return "Venue";
  if (/american dream|mall|shopping/i.test(address)) return "Shopping";
  if (/manhattan/i.test(address)) return "Manhattan";
  if (/brooklyn/i.test(address)) return "Brooklyn";
  if (/queens|bronx/i.test(address)) return "Queens";
  return "Landmark";
}

function DealCard({ deal, featured }) {
  const category = getCategory(deal.destination);
  const icon = CATEGORY_ICONS[category] || "🗽";
  const departure = new Date(deal.departureAt);
  const returnTime = new Date(deal.returnAt);

  return (
    <div className={`bg-white rounded-2xl shadow-lg overflow-hidden ${featured ? "flex flex-col md:flex-row" : ""}`}>
      {deal.imageUrl ? (
        <img
          src={deal.imageUrl}
          alt={deal.title}
          className={`object-cover ${featured ? "md:w-1/2 h-64 md:h-auto" : "w-full h-40"}`}
        />
      ) : (
        <div className={`bg-slate-200 flex items-center justify-center ${featured ? "md:w-1/2 h-64 md:h-auto" : "w-full h-40"}`}>
          <span className="text-6xl">{icon}</span>
        </div>
      )}
      <div className={`p-4 ${featured ? "flex-1" : ""}`}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">↺ Round Trip</span>
            <h3 className="font-bold text-lg mt-1">{deal.title}</h3>
            <p className="text-sm text-slate-500 flex items-center gap-1 mt-0.5">
              <span>{icon}</span> {deal.destination}
            </p>
          </div>
          <div className="text-right flex-shrink-0">
            <p className="text-xl font-bold text-slate-900">${deal.price}</p>
            <p className="text-xs text-slate-500">{deal.passengerCount} passengers</p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-4 text-sm text-slate-600">
          <div>
            <p className="font-medium">🛫 {departure.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</p>
            <p className="text-xs text-slate-400">{departure.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</p>
          </div>
          <div>
            <p className="font-medium">🛬 {returnTime.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</p>
            <p className="text-xs text-slate-400">{returnTime.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</p>
          </div>
        </div>
        <Link
          to={`/deals/${deal.id}`}
          className="mt-3 block w-full bg-amber-500 hover:bg-amber-600 text-white text-center font-semibold py-2.5 rounded-xl transition-colors"
        >
          View Deal
        </Link>
      </div>
    </div>
  );
}

export default function DealsPage() {
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("All");

  useEffect(() => {
    api.deals.list()
      .then(setDeals)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const categories = ["All", "Manhattan", "Brooklyn", "Queens", "Airport", "Venue", "Shopping"];
  const filtered = filter === "All" ? deals : deals.filter((d) => getCategory(d.destination) === filter);
  const featured = deals.slice(0, 2);

  return (
    <div className="min-h-full bg-slate-50">
      {/* Header */}
      <div className="bg-slate-900 text-white px-4 py-6">
        <h1 className="text-2xl font-bold">NYC Trip Packages</h1>
        <p className="text-slate-400 text-sm mt-1">Round-trip deals for groups · Fixed price · No metered fares</p>
      </div>

      {/* Hero Carousel */}
      {featured.length > 0 && (
        <div className="px-4 py-4">
          <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-3">Featured Deals</h2>
          <div className="space-y-3">
            {featured.map((deal) => (
              <DealCard key={deal.id} deal={deal} featured />
            ))}
          </div>
        </div>
      )}

      {/* Filter chips */}
      <div className="px-4 pb-3 flex gap-2 overflow-x-auto">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
              filter === cat ? "bg-slate-900 text-white" : "bg-white text-slate-600 border border-slate-200 hover:border-slate-400"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Deal grid */}
      <div className="px-4 pb-8">
        {loading ? (
          <div className="text-center py-12 text-slate-400">Loading deals...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-slate-400">No deals available yet.</p>
            <p className="text-sm text-slate-400 mt-1">Check back soon for exciting NYC trip packages!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((deal) => (
              <DealCard key={deal.id} deal={deal} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}