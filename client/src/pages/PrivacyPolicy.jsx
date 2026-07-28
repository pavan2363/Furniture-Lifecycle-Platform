import React from 'react';
import { Lock, Eye, FileText, CheckCircle2 } from 'lucide-react';

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-stone-950 text-stone-200 py-12 px-6">
      <div className="max-w-4xl mx-auto space-y-8 glass-panel p-8 md:p-12 rounded-3xl border border-stone-800">
        <div className="border-b border-stone-800 pb-6 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
            <Lock className="w-4 h-4" />
            <span>Data Protection & Privacy</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-stone-50">Privacy Policy</h1>
          <p className="text-xs text-stone-400">Last Updated: July 28, 2026</p>
        </div>

        <div className="space-y-6 text-sm text-stone-300 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-stone-100">1. Information We Collect</h2>
            <p>
              We collect information necessary for peer-to-peer furniture transactions and accredited partner verification:
            </p>
            <ul className="list-disc list-inside space-y-1 text-xs text-stone-400 pl-2">
              <li>Account Credentials: Name, email address, hashed password, phone number.</li>
              <li>Address & Telemetry: Physical street address, city, state, zip code, and Mapbox geolocation coordinates.</li>
              <li>Partner Accreditation Data: 80G tax registration numbers and facility permits.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-stone-100">2. Address Confidentiality & Restricted Disclosure</h2>
            <p>
              Exact street addresses and phone numbers are hidden from public browsing feeds. Detailed pickup addresses are disclosed <strong>ONLY</strong> to confirmed transaction counterparties after a request or claim has been accepted by the lister.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-stone-100">3. Encryption & Data Security</h2>
            <p>
              Passwords are encrypted using bcrypt with salt rounds of 10. Access tokens use high-entropy JWT signatures. All API communications and database queries enforce TLS 1.3 encryption in transit.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-stone-100">4. Cookie & Consent Notice</h2>
            <p>
              We use essential HTTP-only cookies (<code className="text-emerald-400 font-mono">accessToken</code>) and browser local storage solely for session authentication, security checks, and user preference state. No third-party advertising tracking cookies are deployed.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
