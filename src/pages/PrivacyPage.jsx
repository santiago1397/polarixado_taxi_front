export default function PrivacyPage() {
  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Privacy Policy</h1>

      <div className="space-y-6 text-sm text-slate-700">
        <section>
          <h2 className="font-semibold text-base mb-2">Information We Collect</h2>
          <p>We collect information you provide directly, including pickup and drop-off locations, contact details, and trip details.</p>
        </section>

        <section>
          <h2 className="font-semibold text-base mb-2">WhatsApp Messaging</h2>
          <p className="mb-2">By providing your phone number, you consent to receive trip-related notifications via WhatsApp, including:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Booking confirmations</li>
            <li>Driver details and vehicle information</li>
            <li>Real-time ride updates</li>
            <li>Receipts and trip summaries</li>
          </ul>
          <p className="mt-2">Message frequency is limited to 1-5 messages per trip. We do not send marketing or promotional content via WhatsApp.</p>
        </section>

        <section>
          <h2 className="font-semibold text-base mb-2">Information Shared with Third Parties</h2>
          <p>WhatsApp (Meta Platforms, Inc.) processes your phone number and message content to deliver notifications. We do not use your contact information for advertising purposes.</p>
        </section>

        <section>
          <h2 className="font-semibold text-base mb-2">How We Use Your Information</h2>
          <p>We use the information to arrange transportation services, process payments, and communicate with you about your trips.</p>
        </section>

        <section>
          <h2 className="font-semibold text-base mb-2">Data Storage</h2>
          <p>Your personal information is stored securely and retained only as long as necessary to provide our services.</p>
        </section>

        <section>
          <h2 className="font-semibold text-base mb-2">Opt-Out</h2>
          <p>You can unsubscribe from WhatsApp messages at any time by requesting to opt out through our app support. This will not affect your ability to use our core taxi services.</p>
        </section>

        <section>
          <h2 className="font-semibold text-base mb-2">Contact Us</h2>
          <p>If you have questions about this privacy policy, please contact us through our app support.</p>
        </section>
      </div>
    </div>
  );
}