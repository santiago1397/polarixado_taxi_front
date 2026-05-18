export default function LocationCard({ which, address, onClick }) {
  const isOrigin = which === "origin";
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full bg-white border rounded-xl px-4 py-3 flex items-center gap-3 text-left hover:border-amber-400 transition-colors"
    >
      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-lg ${isOrigin ? "bg-green-100" : "bg-red-100"}`}>
        {isOrigin ? "📍" : "📍"}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-slate-500 uppercase">{isOrigin ? "Pickup" : "Dropoff"}</p>
        <p className={`text-sm truncate ${address ? "text-slate-900" : "text-slate-400"}`}>
          {address || "Enter location"}
        </p>
      </div>
      <div className="text-slate-300 text-lg">›</div>
    </button>
  );
}