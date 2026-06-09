import { fmtMoney } from "../lib/fare.js";

export default function FareSummary({ distanceMiles, etaMin, fare }) {
  if (!fare) return null;
  return (
    <div className="bg-white border rounded-xl p-4">
      <h3 className="font-semibold mb-2">Trip estimate</h3>
      <div className="flex justify-between text-sm"><span>Distance</span><span>{distanceMiles.toFixed(2)} mi</span></div>
      <div className="flex justify-between text-sm"><span>ETA</span><span>{Math.round(etaMin)} min</span></div>
      <hr className="my-2" />
      <div className="flex justify-between text-sm"><span>Base</span><span>{fmtMoney(fare.base, fare.currency)}</span></div>
      <div className="flex justify-between text-sm"><span>Distance ({distanceMiles.toFixed(2)} mi)</span><span>{fmtMoney(fare.perMileTotal, fare.currency)}</span></div>
      <div className="flex justify-between text-sm"><span>Time ({Math.round(etaMin)} min)</span><span>{fmtMoney(fare.perMinuteTotal, fare.currency)}</span></div>
      <div className="flex justify-between font-bold mt-1"><span>Total</span><span>{fmtMoney(fare.total, fare.currency)}</span></div>
    </div>
  );
}
