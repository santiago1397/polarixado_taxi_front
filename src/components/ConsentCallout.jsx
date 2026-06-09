import { useLocale } from "../lib/useLocale.jsx";

export const CONSENT_TEXT_VERSION = "v1-2026-06-09";

export default function ConsentCallout({ className = "" }) {
  const { t } = useLocale();
  return (
    <div
      className={`bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-slate-700 leading-relaxed ${className}`}
      role="note"
      aria-label="Consent disclosure"
    >
      <p>
        <span aria-hidden="true" className="mr-1">🔒</span>
        {t("consent.prefix")}
        <a
          href="/privacy#sms-whatsapp"
          target="_blank"
          rel="noopener noreferrer"
          className="underline text-amber-700 hover:text-amber-800 font-medium"
        >
          {t("consent.link")}
        </a>
        {t("consent.suffix")}
      </p>
    </div>
  );
}
