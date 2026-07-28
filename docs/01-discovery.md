# Phase 1: Product Discovery & Requirements Specification

**Platform Name**: Furniture LifeCycle  
**Vision**: A single decision point for household and commercial furniture disposition that guarantees zero landfill waste through unified buying/selling, verified NGO donation, raw material recycling, and eco-certified disposal.

---

## 1. Problem Statement

### The Problem
Millions of tons of usable and recyclable furniture end up in municipal landfills every year. When an individual or business decides to part with a piece of furniture (due to moving, renovating, downsizing, or wear and tear), they face a high-friction decision process:

1. **Selling friction**: Listing on platforms like OLX or Facebook Marketplace requires handling lowball offers, spam, safety concerns during home visits, and flaky buyers.
2. **Donation hurdles**: Donating to NGOs often fails because donors do not know which local organizations need specific items, lack transport options, or cannot obtain tax receipts.
3. **Recycling opacity**: Broken or severely worn furniture containing reusable timber, steel, or foam is routinely thrown into garbage dumps because consumers have no direct access to industrial recyclers.
4. **Illegal / Uncertified Disposal**: When selling or donating fails, users hire informal junk haulers who often fly-tip furniture illegally into rivers or municipal dumps.

### Root Cause
Existing platforms treat furniture disposition as a purely transactional **peer-to-peer sale** or a passive **giveaway board**. No existing solution offers an **intelligent single decision point** backed by **verified partners** to handle the complete physical lifecycle of furniture.

---

## 2. Competitive Analysis & Market Gap

| Feature / Dimension | OLX / Classifieds | Facebook Marketplace | Freecycle / Local Boards | Local NGO Drives | **Furniture LifeCycle Platform** |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Primary Focus** | P2P Buying & Selling | P2P Local Listings | Free Peer Giveaways | Ad-hoc Charitable Giving | **Unified 4-Channel Lifecycle** |
| **Verified NGO Matching** | ❌ No | ❌ No | ❌ Rare / Unverified | ⚠️ Manual / Disconnected | **✅ Yes (Vetted NGOs + Needs Matching)** |
| **Automated Tax Receipts** | ❌ No | ❌ No | ❌ No | ⚠️ Paper / Delayed | **✅ Yes (Instant 80G / Tax Receipts)** |
| **Raw Material Recycling** | ❌ No | ❌ No | ❌ No | ❌ No | **✅ Yes (Wood/Metal/Foam Extraction)** |
| **Certified Eco-Disposal** | ❌ No | ❌ No | ❌ No | ❌ No | **✅ Yes (Zero-Landfill Certificate)** |
| **Integrated Pickup Logistics** | ⚠️ Seller / Buyer Arranged | ⚠️ Self-arranged | ⚠️ Buyer Pick-up | ⚠️ Inconsistent NGO Vans | **✅ Integrated Partner Logistics** |
| **Escrow Buyer Protection** | ❌ No (Direct Cash/UPI) | ❌ Optional / Regional | N/A | N/A | **✅ Escrow Hold or Pay-on-Pickup** |
| **Single Decision Routing** | ❌ No | ❌ No | ❌ No | ❌ No | **✅ Yes (One listing -> 4 pathways)** |

### Key Strategic Differentiator
**Furniture LifeCycle is the only platform that answers "What do I do with this furniture?" in one place.** If an item is valuable, it gets sold with escrow protection. If it's usable, it gets matched with verified NGOs. If it's damaged, materials are extracted by certified recyclers. If it's non-recyclable, it is responsibly incinerated or processed for zero landfill impact.

---

## 3. User Personas (5 Platform Roles)

### Persona 1: Customer (Seller / Donor / Recycler)
- **Profile**: Priya Sharma, 32, Urban Apartment Resident moving to a new city.
- **Goals**: Quickly clear out 3 items (sofa set, dining table, broken study desk) without hassle, receive fair value for good items, and ensure damaged items don't end up in a landfill.
- **Pain Points**: Waste of time dealing with non-serious buyers on Facebook; no way to haul heavy broken desk; wants a tax receipt for sofa donation.
- **Key Platform Workflow**: Creates one post -> selects disposition recommendation or sets listing type -> schedules doorstep pickup.

### Persona 2: NGO Representative (Donation Receiver)
- **Profile**: Brother Thomas, Operations Director at Hope Shelter & Community Care.
- **Goals**: Source sturdy beds, tables, and storage units for shelter occupants with zero acquisition cost and predictable delivery schedules.
- **Pain Points**: Flooded with unusable broken junk; lack of transport vehicles; administrative burden issuing tax exemption receipts.
- **Key Platform Workflow**: Reviews matched donation requests -> accepts listing -> receives item via platform pickup -> auto-generates digital tax receipt.

### Persona 3: Certified Recycler (Material Extractor)
- **Profile**: Rajesh Patel, Managing Director at EcoCraft Timber & Metal Processing.
- **Goals**: Acquire bulk wood, steel frames, aluminum joints, and polyurethane foam for raw material reprocessing.
- **Pain Points**: Inconsistent feedstock supply; high procurement logistics costs; sorting mixed garbage.
- **Key Platform Workflow**: Receives consolidated recycling listing alerts by zone -> bids or accepts bulk material pickup requests -> logs material extraction tonnage.

### Persona 4: Disposal Partner (Zero-Landfill Logistics Specialist)
- **Profile**: Vikram Singh, Fleet Manager at CleanEarth EcoDisposal Logistics.
- **Goals**: Fill fleet routes for waste collection and generate steady revenue from eco-disposal fees and certified processing.
- **Pain Points**: Inefficient route planning; competing with illegal dumpers who undercharge by fly-tipping.
- **Key Platform Workflow**: Accepts disposal pickup tasks -> updates pickup status in real-time -> uploads manifest certificate of zero-landfill breakdown.

### Persona 5: Platform Admin (Verification & Operations Director)
- **Profile**: Ananya Roy, Head of Operations at Furniture LifeCycle.
- **Goals**: Verify NGO tax credentials, vet recycling and disposal partners, monitor escrow disbursements, and track total environmental landfill diversion metrics.
- **Pain Points**: Managing dispute resolution between buyers and sellers; preventing fraudulent NGO registrations.
- **Key Platform Workflow**: Reviews partner accreditation applications -> audits flagged listings -> monitors system-wide impact dashboard.

---

## 4. Functional & Non-Functional Requirements

### Functional Requirements (FR)

#### FR-1: Authentication & Multi-Role Profile Management
- **FR-1.1**: Secure user registration and login supporting 5 distinct roles (`CUSTOMER`, `NGO`, `RECYCLER`, `DISPOSAL_PARTNER`, `ADMIN`).
- **FR-1.2**: JWT-based session management with encrypted password storage (bcrypt).
- **FR-1.3**: Role-specific profile onboarding (NGOs upload tax exemption certs; Recyclers & Disposal partners upload business licenses and fleet details).

#### FR-2: Unified Item Listing & Intelligent Disposition Selector
- **FR-2.1**: Multi-photo upload per item with Cloudinary image storage.
- **FR-2.2**: Item classification attributes: category, dimensions, primary materials (wood, metal, leather, fabric, glass), and self-reported condition (Like New, Good, Fair, Damaged/For Parts).
- **FR-2.3**: Disposition channel selection: User can list under **Sell**, **Donate**, **Recycle**, or **Dispose**, or click "Recommend Disposition".

#### FR-3: Secondary Marketplace (BUY / SELL Channel)
- **FR-3.1**: Price listing with optional negotiation toggles.
- **FR-3.2**: Payment escrow hold option (or "Pay on Pickup" toggle).
- **FR-3.3**: Distance-based filtering using geocoding and Mapbox API coordinates.

#### FR-4: Verified NGO Donation Channel
- **FR-4.1**: NGO Wishlist Matching: NGOs specify item categories they need.
- **FR-4.2**: Instant match notifications to eligible NGOs within radius.
- **FR-4.3**: Automated generation of PDF tax deduction receipts sent via email (Nodemailer/Resend) upon successful pickup confirmation.

#### FR-5: Material Recycling & Eco-Disposal Logistics
- **FR-5.1**: Recycler feed displaying items tagged with recoverable materials.
- **FR-5.2**: Certified Disposal booking: Fee estimation calculator based on item size/weight and location.
- **FR-5.3**: Digital Manifest & Zero-Landfill Certificate issuance uploaded by disposal partner.

#### FR-6: Real-time Communication & Pickup Tracking
- **FR-6.1**: Real-time Socket.IO chat between listing owner and buyer/partner.
- **FR-6.2**: Live status pipeline for pickup requests (`PENDING` -> `ACCEPTED` -> `SCHEDULED` -> `IN_TRANSIT` -> `COMPLETED`).

#### FR-7: Admin Portal & System Moderation
- **FR-7.1**: Partner verification queue for NGO credentials, Recycler accreditation, and Disposal Partner licenses.
- **FR-7.2**: Real-time impact dashboard aggregating total weight diverted from landfills, active listings, and completed pickups.

---

### Non-Functional Requirements (NFR)

#### NFR-1: Security & Compliance
- Passwords salted and hashed with bcrypt (cost factor >= 10).
- Stateless JWT authentication headers with 24-hour expiration.
- Strict Role-Based Access Control (RBAC) enforced on all restricted API routes.

#### NFR-2: Performance & Latency
- Frontend page load time under 2.0 seconds on standard 4G connections.
- Backend API response latency under 200ms for standard CRUD queries.
- Image uploads compressed on client/Cloudinary to keep max file size < 2MB.

#### NFR-3: Scalability & Architecture
- REST API structured cleanly for horizontal scaling on cloud environments.
- Modular code architecture separating controllers, models, routes, and services.

#### NFR-4: Usability & Mobile Responsiveness
- 100% responsive design adapting seamlessly across desktop, tablet, and mobile screen sizes.
- WCAG 2.1 AA accessibility compliant contrast ratios and interactive focus states.

---

## 5. Success Metrics & Impact KPIs

To evaluate platform performance and environmental effectiveness, Furniture LifeCycle will measure:

| Metric | Target (First 12 Months) | Measurement Method |
| :--- | :--- | :--- |
| **Landfill Waste Diverted** | **> 250 Metric Tons** | Calculated from item material weight logs upon pickup completion |
| **Average Time-to-Pickup (TTP)** | **< 48 Hours** | Timestamp delta between pickup request creation and completed status |
| **Verified Partner CSAT** | **> 4.7 / 5.0** | Post-pickup rating survey completed by NGOs and Recyclers |
| **Donation Matching Efficiency** | **> 85% match rate** | Percentage of donated items accepted by verified NGOs within 72 hours |
| **Zero-Landfill Compliance** | **100%** | Audit of disposal partner manifests uploaded to Admin portal |

---

## 6. MVP Scope vs. Multi-Phase Roadmap

### MVP Scope (Phases 0 - 3)
- Monorepo setup, environment architecture, agent rules (Phase 0).
- Comprehensive Product Discovery specification (Phase 1).
- MongoDB database schemas for Users, Listings, Pickup Requests, Reviews, and Impact Logs (Phase 2).
- Complete REST API & Auth system for all 5 roles (Phase 2).
- React + Vite + Tailwind frontend featuring listing creation, 4 disposition channels, NGO wishlist matching, and Admin dashboard (Phase 3).
- Real-time Socket.IO chat and status updates (Phase 3).

### Multi-Phase Future Roadmap (Phases 4 - 5)
- **Phase 4 (AI Integration)**: Computer Vision (YOLOv8 + OpenCV) for automatic furniture condition detection and automatic price/disposition recommendation.
- **Phase 5 (Advanced Logistics & AI Agent)**: Route optimization for recycling fleet drivers, automated tax filing integration for NGOs, and LLM-powered buyer-seller negotiation agent.
