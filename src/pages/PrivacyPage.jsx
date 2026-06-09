import { useLocale } from "../lib/useLocale.jsx";

export default function PrivacyPage() {
  const { t } = useLocale();
  const p = (key) => t(`privacy.${key}`);

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-1">{p("title")}</h1>
      <p className="text-xs text-slate-500 mb-6">{p("lastUpdated")}</p>

      <div className="space-y-6 text-sm text-slate-700">
        <section>
          <h2 className="font-semibold text-base mb-2">{p("collect.title")}</h2>
          <p>{p("collect.body")}</p>
        </section>

        <section id="sms-whatsapp" className="scroll-mt-20">
          <h2 className="font-semibold text-base mb-2">{p("messages.title")}</h2>
          <p className="mb-2">{p("messages.body")}</p>
          <ul className="list-disc pl-5 space-y-1">
            {t("privacy.messages.items").map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
          <p className="mt-2">{p("messages.frequency")}</p>
          <p className="mt-3 font-medium">{p("messages.thirdParty")}</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>{p("messages.smsProvider")}</li>
            <li>{p("messages.whatsappProvider")}</li>
          </ul>
        </section>

        <section>
          <h2 className="font-semibold text-base mb-2">{p("use.title")}</h2>
          <p>{p("use.body")}</p>
        </section>

        <section>
          <h2 className="font-semibold text-base mb-2">{p("storage.title")}</h2>
          <p>{p("storage.body")}</p>
        </section>

        <section>
          <h2 className="font-semibold text-base mb-2">{p("optOut.title")}</h2>
          <p>{p("optOut.body")}</p>
        </section>

        <section>
          <h2 className="font-semibold text-base mb-2">{p("contact.title")}</h2>
          <p>{p("contact.body")}</p>
        </section>
      </div>
    </div>
  );
}
