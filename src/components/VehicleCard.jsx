import { fmtMoney } from "../lib/fare.js";
import { VEHICLE_TYPES } from "../lib/fare.js";

export default function VehicleCard({ vehicleType, fare, selected, onSelect }) {
  const info = VEHICLE_TYPES[vehicleType];
  if (!info) return null;

  return (
    <button
      type="button"
      onClick={() => onSelect(vehicleType)}
      className={`w-full bg-white border rounded-xl px-4 py-3 flex items-center gap-3 text-left transition-all ${selected ? "border-amber-500 ring-2 ring-amber-100" : "hover:border-amber-300"}`}
    >
      <div className="text-2xl">{info.icon}</div>
      <div className="flex-1">
        <p className="font-semibold text-sm">{info.label}</p>
        <p className="text-xs text-slate-500">{info.seats} passengers</p>
      </div>
      <div className="text-right">
        <p className="font-bold text-base">{fare ? fmtMoney(fare.total, fare.currency) : "—"}</p>
      </div>
    </button>
  );
}