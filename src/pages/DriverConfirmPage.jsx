import { useEffect } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";

export default function DriverConfirmPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const ok = params.get("ok") === "1";
  const already = params.get("already") === "1";
  const error = params.get("error");
  const token = params.get("token");

  useEffect(() => {
    if (token && !ok && !already && !error) {
      const base = import.meta.env.VITE_API_URL || "/api";
      window.location.replace(`${base}/trips/${id}/driver-confirm?token=${encodeURIComponent(token)}`);
    }
  }, [token, ok, already, error, id]);

  if (token && !ok && !already && !error) {
    return (
      <div className="max-w-xl mx-auto p-6">
        <div className="rounded-xl p-6 bg-slate-100 text-slate-800">
          <h1 className="text-2xl font-bold mb-2">Confirming…</h1>
          <p>Please wait while we confirm trip {id}.</p>
        </div>
      </div>
    );
  }

  let title, body, color;
  if (error) {
    title = "Confirmation failed";
    body = error === "not found" ? `Trip ${id} was not found.` : `Could not confirm: ${error}.`;
    color = "bg-red-100 text-red-800";
  } else if (already) {
    title = "Already confirmed";
    body = `Trip ${id} was already confirmed. Thanks!`;
    color = "bg-amber-100 text-amber-800";
  } else if (ok) {
    title = "Trip confirmed";
    body = `Thanks for confirming trip ${id}. The customer has been notified you're on it.`;
    color = "bg-emerald-100 text-emerald-800";
  } else {
    title = "Confirm trip";
    body = "Open the confirmation link from your email to confirm this trip.";
    color = "bg-slate-100 text-slate-800";
  }

  return (
    <div className="max-w-xl mx-auto p-6">
      <div className={`rounded-xl p-6 ${color}`}>
        <h1 className="text-2xl font-bold mb-2">{title}</h1>
        <p>{body}</p>
      </div>
      <p className="mt-6 text-sm text-slate-600">
        Trip ID: <b>{id}</b> &middot; <Link className="underline" to={`/trip/${id}`}>View ticket</Link>
      </p>
    </div>
  );
}
