import { useState } from "react";

const MIN_ADVANCE_MS = 30 * 60 * 1000; // 30 minutes

export default function ScheduleButton({ mode, scheduledAt, onChange }) {
  const [open, setOpen] = useState(false);

  function handleMode(m) {
    if (m === "ASAP") {
      onChange({ mode: "ASAP", scheduledAt: null });
      setOpen(false);
    } else {
      onChange({ mode: "SCHEDULED", scheduledAt: scheduledAt || "" });
      setOpen(false);
    }
  }

  function handleScheduledAt(v) {
    onChange({ mode: "SCHEDULED", scheduledAt: v });
  }

  function getMinDatetime() {
    return new Date(Date.now() + MIN_ADVANCE_MS).toISOString().slice(0, 16);
  }

  function isValidScheduledTime(value) {
    if (!value) return false;
    const selected = new Date(value).getTime();
    return selected >= Date.now() + MIN_ADVANCE_MS;
  }

  const label = mode === "SCHEDULED" && scheduledAt
    ? new Date(scheduledAt).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })
    : "Pickup in 30 mins";

  const isValid = mode === "ASAP" || isValidScheduledTime(scheduledAt);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full bg-slate-900 text-white rounded-xl py-3 px-4 flex items-center justify-between text-sm font-medium hover:bg-slate-800 transition-colors"
      >
        <span>🕐 {label}</span>
        <span className="text-slate-400">›</span>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute bottom-full left-0 right-0 mb-2 bg-white rounded-xl shadow-lg border z-50 overflow-hidden">
            <button
              onClick={() => handleMode("ASAP")}
              className={`w-full px-4 py-3 text-left text-sm hover:bg-amber-50 transition-colors ${mode === "ASAP" ? "bg-amber-50 font-semibold" : ""}`}
            >
              🕐 Pickup in 30 mins
            </button>
            <div className="border-t px-4 py-3">
              <p className="text-xs text-slate-500 mb-2">Schedule for later</p>
              <input
                type="datetime-local"
                className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 ${!isValid && scheduledAt ? "focus:ring-red-400 border-red-400" : "focus:ring-amber-400"}`}
                value={scheduledAt || ""}
                min={getMinDatetime()}
                onChange={(e) => handleScheduledAt(e.target.value)}
              />
              {!isValid && scheduledAt && (
                <p className="text-xs text-red-500 mt-1">Pick at least 30 mins from now</p>
              )}
              <button
                onClick={() => setOpen(false)}
                disabled={mode === "SCHEDULED" && !isValid}
                className="mt-2 w-full bg-amber-500 text-white rounded-lg py-2 text-sm font-semibold disabled:opacity-40"
              >
                Confirm
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}