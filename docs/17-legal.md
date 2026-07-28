# Phase 17 — Legal & Compliance Specification & Disclaimers

**Project**: Furniture LifeCycle Platform  
**Document**: Operational Legal Framework & Compliance Policy  
**Notice**: *This document and the associated website terms are provided for operational drafting support for platform implementation. They do NOT constitute formal legal advice. Platform operators should consult licensed legal counsel before commercial deployment.*  
**Date**: July 28, 2026  

---

## 1. Terms of Service Specification

### 1.1 Platform Role & Intermediary Status
Furniture LifeCycle operates as an online communications and matching platform connecting furniture owners ("Listers") with secondary buyers, accredited Non-Governmental Organizations ("NGOs"), industrial material recyclers, and certified eco-disposal partners (collectively, "Receiving Parties"). Furniture LifeCycle is not a direct seller, manufacturer, transporter, or warehouse operator.

### 1.2 "As-Is" Furniture Condition & Physical Safety Waiver
1. **As-Is Basis**: All items listed across the `SELL`, `DONATE`, `RECYCLE`, and `DISPOSE` channels are transferred on an **"AS-IS, WHERE-IS"** basis with all faults and defects, whether latent or patent.
2. **No Warranties**: Furniture LifeCycle makes no representations or warranties, express or implied, regarding:
   - Structural integrity, load-bearing safety, or material stability of pre-owned furniture.
   - Freedom from contaminants, moulds, pests, or hazardous treatments (`treated_chemical`, `mould_moisture`).
   - Fitness for a particular domestic or commercial purpose.
3. **Physical Transport & Loading Risk**: The Lister and Receiving Party assume sole responsibility for physical pickup, disassembling, loading, transport, and unloading. Furniture LifeCycle disclaims all liability for physical injuries, property damage, or handling accidents incurred during furniture handover.

### 1.3 Partner Verification Status Disclaimer
> **IMPORTANT NOTICE REGARDING PARTNER VERIFICATION**  
> The designation **"VERIFIED"** attached to an NGO, Recycler, or Disposal Partner profile indicates **ONLY** that administrative credentials (such as 80G tax exemption certificates, corporate registration numbers, or facility processing permits) have been submitted to and checked by platform administrators.  
> 
> **"VERIFIED" STATUS DOES NOT CONSTITUTE A GUARANTEE, WARRANTY, ENDORSEMENT, BACKGROUND CHECK, OR LEGAL CERTIFICATION OF A PARTNER'S FINANCIAL SOLVENCY, OPERATIONAL SAFETY, OR SERVICE QUALITY.** Users are advised to exercise independent due diligence during physical handovers.

### 1.4 Escrow Payments & Dispute Terms
1. **Escrow Holding**: Payments for `SELL` items are held in platform escrow (`ESCROW_HOLD`) upon buyer checkout.
2. **Release Condition**: Funds are released to the seller (`RELEASED_TO_SELLER`) only when the buyer confirms item inspection and handover.
3. **Dispute Window**: If a item is grossly misdescribed or unsafe, the buyer must raise a dispute prior to releasing escrow funds.

---

## 2. Privacy & Data Handling Policy

### 2.1 Information Collected
- **Account Identification**: Name, email address, hashed password, phone number, and optional avatar URL.
- **Physical Address & Telemetry**: Street address, city, state, zip code, and Mapbox latitude/longitude coordinates.
- **Partner Accreditation Documents**: Registration numbers, 80G tax exemption certificates, and processing facility permits.

### 2.2 Data Protection & Confidentiality
1. **Restricted Address Telemetry**: Exact street addresses and phone numbers are hidden from public feeds and disclosed **ONLY** to confirmed transaction counterparties after a request/claim is accepted.
2. **Encryption Standards**: All passwords are hashed using bcrypt with salt rounds of 10. Access tokens use high-entropy JWT signatures. Database connections enforce TLS 1.3 encryption in transit.

### 2.3 Cookie & Local Storage Usage Notice
Platform services use essential HTTP-only cookies (`accessToken`, `refreshToken`) and browser local storage solely for session authentication, security checks, and user preference state. No third-party advertising tracking cookies are deployed.

---

## 3. Application Footer Disclaimer Banner

```html
<footer class="bg-stone-950 text-stone-400 py-6 px-4 border-t border-stone-800 text-xs text-center">
  <div class="max-w-6xl mx-auto space-y-2">
    <p>© 2026 Furniture LifeCycle Platform. All rights reserved.</p>
    <p class="text-stone-500 text-[11px] max-w-3xl mx-auto">
      <strong>Legal Notice:</strong> This platform documentation, Terms of Service, and Privacy Policy are provided for operational drafting support and do not constitute formal legal advice. "VERIFIED" partner badges reflect administrative document checks and do not represent a legal warranty or performance guarantee.
    </p>
    <div class="flex justify-center gap-4 text-amber-400 font-semibold pt-1">
      <a href="/terms" class="hover:underline">Terms of Service</a>
      <span>•</span>
      <a href="/privacy" class="hover:underline">Privacy Policy</a>
    </div>
  </div>
</footer>
```
