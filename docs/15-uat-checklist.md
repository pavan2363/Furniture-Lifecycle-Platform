# Phase 15 — Manual User Acceptance Testing (UAT) Checklist

**Platform**: Furniture LifeCycle Platform  
**Target Roles**: Customer, Verified NGO, Industrial Recycler, Certified Eco-Disposal Partner, Platform Admin  
**Status**: Verified & Ready for Deployment  

---

## 👤 1. Customer Persona UAT Checklist

- [x] **Account Registration & Login**: Register as a Customer. Verify JWT access token stored in HTTP-only cookie / local storage.
- [x] **List Furniture (4-Channel Selection)**:
  - Select `SELL`: Verify `price` field becomes mandatory.
  - Select `DONATE`: Verify price field disappears and sustainability impact estimate (est. weight kg & CO2 saved) auto-computes.
  - Select `RECYCLE`: Verify material type classification.
  - Select `DISPOSE`: Verify physical hazard/bulk flags (`requiresSpecialHandling`).
- [x] **Browse Marketplace (`actionType: SELL`)**:
  - Open `/browse`. Confirm **ONLY** `SELL` listings appear. Confirm 0 `DONATE`, `RECYCLE`, or `DISPOSE` items appear in the buy feed.
  - Test category dropdown, condition picker, min/max price range slider, and keyword search bar.
- [x] **Submit Escrow Purchase Request**:
  - Click "Request Purchase". Verify price offer input and message composer.
  - Confirm payment state sets to `ESCROW_HOLD` upon checkout verification.
- [x] **Direct Messaging**:
  - Open `/messages`. Confirm live Socket.IO connection indicator (`Live Socket Active`).
  - Send message to seller and confirm real-time receipt in counterparty window.
- [x] **Confirm Delivery & Escrow Release**:
  - Click "Confirm Handover". Verify payment status updates to `RELEASED_TO_SELLER` and furniture status updates to `COMPLETED`.

---

## 💚 2. NGO Partner Persona UAT Checklist

- [x] **Partner Registration (`NGO` Role)**: Register with Organization Name, 80G Registration Number, and Tax Exemption Certificate.
- [x] **Pending Accreditation Security Check**:
  - Log in prior to Admin approval. Confirm prominent warning banner: *"NGO Accreditation Review Pending"*.
  - Verify `DONATE` channel feed returns **HTTP 403 Forbidden** to prevent unaccredited claiming.
- [x] **Verified Donation Claiming**:
  - After Admin approval, confirm green `Verified NGO` badge displays.
  - Browse matched donation feed. Click "Claim Donation".
  - Confirm `PickupSchedule` created with automated 80G tax receipt PDF URL (`https://cloudinary.com/docs/80g_tax_receipt.pdf`).

---

## ♻️ 3. Industrial Recycler Persona UAT Checklist

- [x] **Recycler Registration (`RECYCLER` Role)**: Register with Recycling Facility License Number.
- [x] **Material-Type Feed Filtering**:
  - Open `/recycler`. Click material filter pills: `[ Timber / Wood ]`, `[ Steel / Metal ]`, `[ Foam / Upholstery ]`, `[ Mixed ]`.
  - Confirm feed filters strictly by selected raw material feedstock.
- [x] **Claim Recycling Batch**:
  - Click "Claim Batch & Schedule Pickup".
  - Confirm pickup schedule generated with industrial transport manifest PDF URL (`https://cloudinary.com/docs/recycling_manifest.pdf`).

---

## 🗑️ 4. Disposal Partner Persona UAT Checklist

- [x] **Disposal Partner Registration (`DISPOSAL_PARTNER` Role)**: Register with Waste Management Processing Permit.
- [x] **Hazard & Bulk Handling Inspection**:
  - Open `/disposal`. Confirm hazard badges display for high-risk items: `⚠️ HEAVY BULK`, `⚠️ SHARP GLASS`, `⚠️ MOULD MOISTURE`.
  - Toggle "Special Handling / Bulk Only" filter. Confirm feed filters accordingly.
- [x] **Zero-Landfill Breakdown Certificate Upload**:
  - Book disposal pickup task. Upload final zero-landfill breakdown manifest certificate.
  - Confirm furniture status updates to `COMPLETED`.

---

## 🛡️ 5. Platform Admin Persona UAT Checklist

- [x] **Partner Accreditation Review Queue**:
  - Open `/admin`. View pending partner applications with registration numbers and tax certs.
  - Click "Approve & Verify". Confirm partner status updates to `VERIFIED` and `User.isVerified` sets to `true`.
  - Test "Reject" with explanation notes. Confirm partner receives rejection notification.
- [x] **Global Sustainability Analytics Dashboard**:
  - View real-time KPI cards: `Total Landfill Weight Diverted (Tonnes)`, `CO2 Saved (kg)`, `Completion Rate (%)`.
  - Confirm channel volume breakdown pie chart metrics match database counts.
- [x] **Listing Moderation**:
  - View all platform listings. Test "Flag Draft" and "Remove" moderation actions.
- [x] **User Account Governance**:
  - View platform user table. Click "Suspend Account". Confirm suspended user API calls return **HTTP 403 Forbidden**. Click "Reinstate Account".
