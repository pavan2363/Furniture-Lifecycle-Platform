# Phase 12 — Payment Architecture Decision & Technical Specification

**Project**: Furniture LifeCycle Platform  
**Channel Scope**: `actionType: 'SELL'` only (Donation, Recycling, and Disposal channels do not involve peer-to-peer monetary sales).  
**Author**: Antigravity AI Engineering  
**Date**: July 28, 2026  

---

## 1. Decision Matrix & Option Selection

| Evaluation Criteria | Option A: Pay-on-Pickup Only | Option B: Dual-Mode Escrow (Razorpay / Stripe) + Pay-on-Pickup Toggle (SELECTED) |
| :--- | :--- | :--- |
| **Buyer Protection** | Low (Risk of offline fraud / non-delivery after travel) | **High** (Funds held in Escrow until buyer inspects and approves item handover) |
| **Seller Security** | Medium (Risk of buyer no-show or lowballing on pickup) | **High** (Funds locked prior to pickup dispatch; guaranteed payment release upon handover) |
| **Platform Revenue Capability** | Non-existent (Zero transaction fee capture) | **High** (Platform takes 3-5% escrow processing commission) |
| **Implementation Complexity** | Low | Medium-High (Requires HMAC webhook signature validation and escrow release API) |
| **MVP Fit** | Acceptable for localized classifieds | **Optimal for Full-Lifecycle Platform Differentiation** |

### Selected Option: Option B — Dual-Mode Escrow Protection Engine

---

## 2. Escrow State Machine & Lifecycle

The platform enforces a strict escrow holding state machine to protect buyers from defective furniture listings and sellers from no-show buyers.

```
       [Buyer Submits Offer]
                 │
                 ▼
      Status: PENDING_PAYMENT
                 │
  (Buyer Pays via Razorpay / Stripe Sandbox)
                 │
                 ▼  <--- Webhook / Signature HMAC Validation (x-razorpay-signature)
       Status: ESCROW_HOLD
                 │
   (Seller Accepts & Item Handed Over)
                 │
        ┌────────┴────────┐
        ▼                 ▼
 [Buyer Approves]   [Dispute Raised]
        │                 │
        ▼                 ▼
Status: RELEASED   Status: REFUNDED
  TO_SELLER
```

---

## 3. Webhook Security & HMAC Verification Architecture

To prevent unauthorized payment status bypasses, all payment confirmations require HMAC-SHA256 signature verification:

1. **Client Checkout**: Buyer opens Razorpay sandbox modal and completes payment.
2. **REST Verification (`POST /api/v1/payments/verify`)**:
   - Signature computed: `crypto.createHmac('sha256', secret).update(order_id + '|' + payment_id).digest('hex')`
   - If match === true: Transitions payment status to `ESCROW_HOLD`.
3. **Webhook Endpoint (`POST /api/v1/payments/webhook`)**:
   - Validates `x-razorpay-signature` header against raw request body.
   - Automatically handles `order.paid` and `payment.authorized` events asynchronously.

---

## 4. Summary

Dual-mode escrow provides immediate buyer confidence for high-value pre-loved furniture while preserving pay-on-pickup flexibility for local neighbourhood exchanges.
