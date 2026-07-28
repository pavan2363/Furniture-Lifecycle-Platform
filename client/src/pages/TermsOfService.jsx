import React from 'react';
import { ShieldAlert, FileText, CheckCircle2 } from 'lucide-react';

export default function TermsOfService() {
  return (
    <div className="min-h-screen bg-stone-950 text-stone-200 py-12 px-6">
      <div className="max-w-4xl mx-auto space-y-8 glass-panel p-8 md:p-12 rounded-3xl border border-stone-800">
        <div className="border-b border-stone-800 pb-6 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider">
            <FileText className="w-4 h-4" />
            <span>Platform Governance & Terms</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-stone-50">Terms of Service</h1>
          <p className="text-xs text-stone-400">Last Updated: July 28, 2026</p>
        </div>

        {/* Legal Disclaimer Callout */}
        <div className="p-4 rounded-2xl bg-amber-950/40 border border-amber-500/30 text-amber-300 text-xs space-y-1">
          <div className="flex items-center gap-2 font-bold text-amber-400 text-sm">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>Operational Drafting Notice</span>
          </div>
          <p>
            This Terms of Service document is provided for operational drafting support for the Furniture LifeCycle platform. It does NOT constitute formal legal advice. Platform operators should consult licensed legal counsel prior to commercial deployment.
          </p>
        </div>

        <div className="space-y-6 text-sm text-stone-300 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-stone-100">1. Platform Intermediary Status</h2>
            <p>
              Furniture LifeCycle operates as an online matching platform connecting furniture listers with buyers, accredited Non-Governmental Organizations ("NGOs"), industrial recyclers, and eco-disposal partners. Furniture LifeCycle is not a direct seller, manufacturer, transporter, or warehouse operator.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-stone-100">2. "As-Is" Item Condition & Physical Safety Waiver</h2>
            <p>
              All furniture items listed across the <strong>SELL</strong>, <strong>DONATE</strong>, <strong>RECYCLE</strong>, and <strong>DISPOSE</strong> channels are transferred on an <strong>"AS-IS, WHERE-IS"</strong> basis with all faults and defects.
            </p>
            <p>
              Furniture LifeCycle disclaims all warranties regarding structural integrity, load-bearing safety, cleanliness, or freedom from pests or moulds. The Lister and Receiving Party assume sole responsibility for physical pickup, disassembling, loading, transport, and unloading.
            </p>
          </section>

          <section className="space-y-2 p-4 rounded-2xl bg-stone-900 border border-stone-800">
            <h2 className="text-lg font-bold text-stone-50 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-amber-400" />
              <span>3. Partner Accreditation Status Disclaimer</span>
            </h2>
            <p className="text-stone-300 text-xs">
              The designation <strong>"VERIFIED"</strong> attached to an NGO, Recycler, or Disposal Partner profile indicates solely that administrative credentials (such as 80G tax exemption certificates, registration numbers, or facility processing permits) have been checked by platform administrators.
            </p>
            <p className="text-amber-300 text-xs font-semibold">
              "VERIFIED" STATUS DOES NOT CONSTITUTE A GUARANTEE, WARRANTY, ENDORSEMENT, BACKGROUND CHECK, OR LEGAL CERTIFICATION OF A PARTNER'S FINANCIAL SOLVENCY, OPERATIONAL SAFETY, OR SERVICE QUALITY.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-stone-100">4. Escrow Payment Terms</h2>
            <p>
              Payments for SELL items are locked in platform escrow (<code className="text-amber-400 font-mono">ESCROW_HOLD</code>) upon buyer checkout. Escrow funds are released to the seller (<code className="text-emerald-400 font-mono">RELEASED_TO_SELLER</code>) only after the buyer inspects the item and approves handover.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
