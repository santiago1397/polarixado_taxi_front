import { fmtMoney, bagTypeLabel } from "../lib/fare.js";
import { VehicleIcon, BagIcon } from "../lib/tierIcons.jsx";
import { Users } from "lucide-react";

export default function VehicleCard({ tierKey, tier, fare, selected, onSelect }) {
  if (!tier) return null;

  return (
    <button
      type="button"
      onClick={() => onSelect(tierKey)}
      className={`w-full bg-white border rounded-xl px-4 py-3 flex items-center gap-3 text-left transition-all ${selected ? "border-amber-500 ring-2 ring-amber-100" : "hover:border-amber-300"}`}
    >
      <VehicleIcon tierKey={tierKey} className="w-7 h-7 text-slate-700 shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm">{tier.label}</p>
        <div className="flex items-center gap-3 text-xs text-slate-500 mt-0.5">
          <span className="inline-flex items-center gap-1">
            <Users className="w-3.5 h-3.5" />
            {tier.seats}
          </span>
          <span className="inline-flex items-center gap-1">
            <BagIcon bagType={tier.bagType} className="w-3.5 h-3.5" />
            {tier.bags} {bagTypeLabel(tier.bagType, tier.bags)}
          </span>
        </div>
      </div>
      <div className="text-right">
        <p className="font-bold text-base">{fare ? fmtMoney(fare.total, fare.currency) : "—"}</p>
        {fare && fare.tollAmount > 0 && (
          <p className="text-xs text-slate-400">Includes tolls</p>
        )}
      </div>
    </button>
  );
}
