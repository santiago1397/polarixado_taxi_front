import { fmtMoney } from "../lib/fare.js";

export default function FareSummary({ distanceMiles, etaMin, fare }) {
  if (!fare) return null;
  const rows = Array.isArray(fare.breakdown) && fare.breakdown.length ? fare.breakdown : null;
  return (
    <div className="bg-white border rounded-xl p-4">
      <h3 className="font-semibold mb-2">Trip estimate</h3>
      <div className="flex justify-between text-sm"><span>Distance</span><span>{distanceMiles.toFixed(2)} mi</span></div>
      <div className="flex justify-between text-sm"><span>ETA</span><span>{Math.round(etaMin)} min</span></div>
      <hr className="my-2" />
      {rows
        ? rows.map((row, i) => (
            <div key={i} className={`flex justify-between text-sm ${row.total ? "font-bold mt-1" : ""}`}>
              <span>{row.label}</span>
              <span>{fmtMoney(row.value, fare.currency)}</span>
            </div>
          ))
        : (
            <>
              <div className="flex justify-between text-sm"><span>Base</span><span>{fmtMoney(fare.base, fare.currency)}</span></div>
              <div className="flex justify-between text-sm"><span>Distance ({distanceMiles.toFixed(2)} mi)</span><span>{fmtMoney(fare.perMileTotal, fare.currency)}</span></div>
              <div className="flex justify-between font-bold mt-1"><span>Total</span><span>{fmtMoney(fare.total, fare.currency)}</span></div>
            </>
          )}
    </div>
  );
}
