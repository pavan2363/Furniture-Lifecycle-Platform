# Phase 4: UI/UX Specification & Wireframe Blueprint

**Platform Name**: Furniture LifeCycle  
**Design System**: Modern Dark Eco Theme (Tailwind CSS, Glassmorphism, Plus Jakarta Sans Typography)  
**Target Document**: Wireframe Layouts, Component Architecture Mapping, User Interaction Flows, Validation Constraints, Responsiveness, and Accessibility (a11y) Rules across 16 Core Platform Views.

---

## 1. Design System & Component Registry

### 1.1 Color Palette & Tokens
- **Background Base**: `#0c0a09` (`stone-950`) - Deep slate black background.
- **Glass Panels**: `rgba(28, 25, 23, 0.7)` with `backdrop-filter: blur(12px)`.
- **Primary Brand (Eco)**: `#22c55e` (`emerald-500`) - Eco actions, buttons, and verified badges.
- **Channel A (SELL)**: `#f59e0b` (`amber-500`) - Secondary marketplace badges and price tags.
- **Channel B (DONATE)**: `#10b981` (`emerald-500`) - NGO social impact badges and tax receipt buttons.
- **Channel C (RECYCLE)**: `#3b82f6` (`blue-500`) - Raw material extraction feeds and recycler bids.
- **Channel D (DISPOSE)**: `#a855f7` (`purple-500`) - Certified zero-landfill disposal services.

### 1.2 Global Component Registry (1:1 React Mapping)

```
client/src/components/
├── common/
│   ├── Button.jsx            # Standard primary, secondary, and ghost buttons
│   ├── Badge.jsx             # Channel & Status pills (SELL, DONATE, RECYCLE, DISPOSE)
│   ├── Input.jsx             # Accessible form fields with error labels
│   ├── Select.jsx            # Custom dropdown select
│   ├── Modal.jsx             # Accessible dialog overlays (focus-trapped)
│   └── ImpactWidget.jsx      # Core Differentiator: Sustainability Landfill Saver Widget
├── layout/
│   ├── Navbar.jsx            # Header with role-aware navigation & notifications
│   ├── Sidebar.jsx           # Role dashboard navigation
│   └── Footer.jsx            # Platform footer with environmental stats
├── listing/
│   ├── ListingCard.jsx       # Grid card for furniture item
│   ├── DispositionPill.jsx   # Interactive 4-channel selector
│   └── ImageGallery.jsx      # Multi-photo upload and lightbox preview
├── chat/
│   ├── ChatWindow.jsx        # Socket.IO message history & input box
│   └── PickupTracker.jsx     # Visual step progress bar for logistics
└── admin/
    ├── PartnerVerifyCard.jsx # NGO / Recycler document audit card
    └── ImpactChart.jsx       # Global landfill diversion metrics chart
```

---

## 2. Distinct Core Component: Sustainability Impact Widget (`ImpactWidget.jsx`)

The **Sustainability Impact Widget** is the signature product differentiator of Furniture LifeCycle. It quantifies the user's tangible contribution to environmental conservation.

### Visual Blueprint (`ImpactWidget.jsx`)

```
+-----------------------------------------------------------------------------------+
| 🌲 YOUR SUSTAINABILITY IMPACT DASHBOARD                                          |
| "You have diverted ~125 kg of furniture from municipal landfills!"                |
+--------------------------------------------------+--------------------------------+
|  [ ♻️ 125 kg ]         [ 💨 250 kg ]            |  CHANNEL DISPOSITION BREAKDOWN |
|  Landfill Saved        CO2 Prevented             |  🟢 Donate: 60%  (75 kg)       |
|                                                  |  🟡 Sell:   20%  (25 kg)       |
|  [ 🌳 6 Trees ]        [ 🚛 3 Pickups ]          |  🔵 Recycle: 15% (18.75 kg)    |
|  Equivalent Saved      Completed                 |  🟣 Dispose: 5%  (6.25 kg)     |
+--------------------------------------------------+--------------------------------+
```

### Component Breakdown
- `ImpactScorecard`: 4 micro-cards showing Landfill Weight (kg), CO2 Prevented (kg), Tree Equivalents, and Completed Pickups.
- `ChannelBreakdownRing`: Visual progress indicators showing percentage breakdown across Sell, Donate, Recycle, and Dispose pathways.
- `ShareBadge`: Social share button generating an impact certificate graphic.

---

## 3. Page Specifications (16 Platform Views)

---

### View 1: Landing Page (`/`)

#### Wireframe Blueprint
```
+-----------------------------------------------------------------------------------+
| [NAVBAR] Logo | Channels | Impact | Browse | [Login] [Get Started]                |
+-----------------------------------------------------------------------------------+
| (HERO) "What should you do with your pre-loved furniture?"                        |
| Single Decision Point for Buy/Sell, Verified NGO Donation, Recycling, Disposal    |
| [Explore Disposition Pathways] [List Item Now]                                   |
+-----------------------------------------------------------------------------------+
| (IMPACT BANNER) Live Global Counter: 245.8 Metric Tons Diverted From Dumps        |
+-----------------------------------------------------------------------------------+
| (4 DISPOSITION PILLARS GRID)                                                      |
| [ 🟡 Buy & Sell ]   [ 🟢 NGO Donation ]   [ 🔵 Recycling ]   [ 🟣 Eco-Disposal ]   |
| Secondary Market    80G Tax Receipts      Material Recovery  Zero-Landfill Cert   |
+-----------------------------------------------------------------------------------+
| (FEATURED LISTINGS) Filter: [All] [Sell] [Donate] [Recycle] [Dispose]             |
| [ListingCard]       [ListingCard]          [ListingCard]     [ListingCard]        |
+-----------------------------------------------------------------------------------+
```

- **Child Components**: `Navbar`, `HeroHeader`, `ImpactBanner`, `PillarCard`, `ListingCard`, `Footer`.
- **User Flow**: User arrives -> views live impact counters -> explores 4 disposition channels -> clicks "Browse" or "Get Started".
- **Validation Rules**: N/A (Public static view).
- **Responsive Behavior**: 4 pillar cards stack to 2x2 grid on Tablet (768px) and single column on Mobile (<640px).
- **Accessibility Notes**: Contrast ratio 7.1:1 on dark background; hero CTA buttons keyboard operable via `Tab` + `Enter`.

---

### View 2: Login Page (`/login`)

#### Wireframe Blueprint
```
+-----------------------------------------------------------------------------------+
| [NAVBAR] Logo                                                                     |
+-----------------------------------------------------------------------------------+
|                             welcome back                                          |
|                       Sign in to Furniture LifeCycle                              |
|                                                                                   |
| Email Address *       [ user@example.com                                 ]        |
| Password *            [ ••••••••••••••••                                 ] [👁️]   |
|                                                                                   |
|                       [  SIGN IN TO ACCOUNT  ]                                    |
|                       Don't have an account? [ Register here ]                    |
+-----------------------------------------------------------------------------------+
```

- **Child Components**: `Navbar`, `Input`, `Button`, `Alert`.
- **User Flow**: Enter email & password -> Click "Sign In" -> JWT stored -> Redirected to role-specific dashboard.
- **Validation Rules**: Email must match valid email pattern; password required (min 6 chars).
- **Responsive Behavior**: Form container max-width 420px, centered on all viewports.
- **Accessibility Notes**: Input fields associated with explicit `<label>` tags; invalid fields announce `aria-invalid="true"` with screen reader error text.

---

### View 3: Register Page (`/register`)

#### Wireframe Blueprint
```
+-----------------------------------------------------------------------------------+
| [NAVBAR] Logo                                                                     |
+-----------------------------------------------------------------------------------+
|                        Create Your LifeCycle Account                              |
| SELECT ROLE: (o) Customer  ( ) NGO Partner  ( ) Recycler  ( ) Disposal Partner    |
|                                                                                   |
| Full Name *           [ Priya Sharma                                     ]        |
| Email Address *       [ priya@example.com                                ]        |
| Password *            [ ••••••••••••••••                                 ]        |
| Phone Number          [ +91 98765 43210                                  ]        |
|                                                                                   |
| (If NGO / Partner Selected):                                                      |
| Org Name *            [ Hope Shelter Foundation                          ]        |
| Tax / Reg No *        [ NGO-80G-99812                                    ]        |
|                                                                                   |
|                       [  CREATE ACCOUNT  ]                                        |
+-----------------------------------------------------------------------------------+
```

- **Child Components**: `Navbar`, `RoleSelectorRadio`, `Input`, `Button`, `FileUpload`.
- **User Flow**: Select role -> Dynamic fields expand -> Submit registration -> Redirected to onboarding setup.
- **Validation Rules**: Name required; Email unique; Password min 8 chars with 1 number; Partner roles require Reg Number.
- **Responsive Behavior**: Role selection pills wrap gracefully on mobile viewports.
- **Accessibility Notes**: Radio group wrapped in `<fieldset>` with `<legend>`; tab navigation cycles through all 4 role pills smoothly.

---

### View 4: Customer Dashboard (`/dashboard/customer`)

#### Wireframe Blueprint
```
+-----------------------------------------------------------------------------------+
| [NAVBAR] Logo | Browse | My Listings | Messages | [Profile Avatar]                |
+-----------------------------------------------------------------------------------+
| Welcome back, Priya! 👋                                                           |
| +-------------------------------------------------------------------------------+ |
| | [ ImpactWidget.jsx ]  ~125kg Landfill Saved | 250kg CO2 Prevented             | |
| +-------------------------------------------------------------------------------+ |
|                                                                                   |
| MY ACTIVE LISTINGS                                       [ + List New Item ]      |
| [ ListingCard (Oak Table) ]    [ ListingCard (Study Desk) ]                       |
| Status: AVAILABLE (SELL)       Status: RESERVED (DONATE)                          |
|                                                                                   |
| RECENT PICKUP SCHEDULES                                                           |
| [ PickupTracker: "Study Desk -> Hope Shelter NGO" | Status: IN_TRANSIT ]           |
+-----------------------------------------------------------------------------------+
```

- **Child Components**: `Navbar`, `ImpactWidget`, `ListingCard`, `PickupTracker`, `Button`.
- **User Flow**: View impact stats -> Monitor active listing status -> Track incoming pickup drivers.
- **Validation Rules**: N/A.
- **Responsive Behavior**: Impact widget switches from 2-column layout to stacked single column on mobile.
- **Accessibility Notes**: Screen readers announce status updates via `aria-live="polite"`.

---

### View 5: Browse Furniture Page (`/browse`)

#### Wireframe Blueprint
```
+-----------------------------------------------------------------------------------+
| [NAVBAR] Logo | Search: [ Sofa, Table... ] | Radius: [ 15 km v ] | [Filter Drawer] |
+-----------------------------------------------------------------------------------+
| DISPOSITION CHANNEL FILTERS: [ All ] [ 🟡 Sell ] [ 🟢 Donate ] [ 🔵 Recycle ] [ 🟣 Dispose ]
+-----------------------------------------------------------------------------------+
| SORT BY: [ Nearest Distance v ]                                 Showing 24 Items  |
|                                                                                   |
| [ListingCard: Teak Dining]   [ListingCard: NGO Desk]   [ListingCard: Metal Frame] |
| 📍 2.4 km away               📍 4.1 km away            📍 5.8 km away             |
| Channel: SELL (₹15,000)      Channel: DONATE           Channel: RECYCLE           |
+-----------------------------------------------------------------------------------+
```

- **Child Components**: `Navbar`, `SearchBar`, `ChannelPillFilter`, `DistanceSlider`, `ListingCard`.
- **User Flow**: Enter search keyword / select channel pill -> Listings update in real-time -> Click card to view details.
- **Validation Rules**: Search input sanitized; radius slider clamped between 1km and 50km.
- **Responsive Behavior**: Sidebar filter drawer collapses into mobile slide-over drawer on screens <768px.
- **Accessibility Notes**: Filter buttons use `aria-pressed="true/false"` state attributes.

---

### View 6: Furniture Details Page (`/listings/:id`)

#### Wireframe Blueprint
```
+-----------------------------------------------------------------------------------+
| [NAVBAR] Logo | [ <- Back to Browse ]                                            |
+-----------------------------------------------------------------------------------+
| (LEFT: Image Gallery)                 | (RIGHT: Listing Details)                  |
| [ Main Image Preview ]                | 🟡 SELL CHANNEL — ₹15,000                 |
| [Thumb1] [Thumb2] [Thumb3]            | Solid Teak Wood Dining Table (6 Seater)   |
|                                       | Condition: Good | Age: 3 Years            |
|                                       | 📍 Location: Indiranagar, Bengaluru       |
|                                       |                                           |
|                                       | 🍃 SUSTAINABILITY METRICS                 |
|                                       | Weight: ~45 kg | CO2 Saved: ~90 kg        |
|                                       |                                           |
|                                       | [  PURCHASE WITH ESCROW HOLD  ]           |
|                                       | [  MESSAGE SELLER VIA CHAT    ]           |
+-----------------------------------------------------------------------------------+
```

- **Child Components**: `Navbar`, `ImageGallery`, `Badge`, `ImpactScorecard`, `Button`, `ChatModal`.
- **User Flow**: Inspect high-res images -> View condition & location -> Click "Purchase with Escrow" or "Message Seller".
- **Validation Rules**: Purchase request requires confirmed delivery address.
- **Responsive Behavior**: Gallery and Details stack vertically on mobile.
- **Accessibility Notes**: Alt text on product images (`alt="Solid Teak Wood Table front view"`).

---

### View 7: List Furniture Page (`/listings/create`)

#### Wireframe Blueprint
```
+-----------------------------------------------------------------------------------+
|                               List Furniture Item                                 |
| Title *               [ Solid Oak Study Table                            ]        |
| Category *            [ Tables & Desks v                                 ]        |
| Condition *           ( ) Like New  (o) Good  ( ) Fair  ( ) Damaged/Parts         |
|                                                                                   |
| SELECT DISPOSITION CHANNEL *:                                                     |
| [ 🟡 SELL ]           [ 🟢 DONATE ]          [ 🔵 RECYCLE ]        [ 🟣 DISPOSE ] |
| Price: [ ₹15,000 ]    Match with NGOs        Material Extraction    Zero-Landfill |
|                                                                                   |
| Photo Upload *        [ + Drag & Drop Images Here (Max 5MB) ]                     |
| Location *            [ 12 MG Road, Bengaluru (Detect Location) ]                 |
|                                                                                   |
|                       [  PUBLISH LISTING  ]                                       |
+-----------------------------------------------------------------------------------+
```

- **Child Components**: `Navbar`, `Input`, `Select`, `DispositionPill`, `FileUpload`, `GeoLocationPicker`, `Button`.
- **User Flow**: Enter item title & details -> Select disposition channel -> If SELL, enter price -> Upload photos -> Set location -> Publish.
- **Validation Rules**: Title required; photos required (at least 1); price required ONLY if SELL selected.
- **Responsive Behavior**: 4 disposition channel cards stack 2x2 on mobile.
- **Accessibility Notes**: Keyboard arrows navigate between disposition pills.

---

### View 8: My Listings Page (`/my-listings`)

#### Wireframe Blueprint
```
+-----------------------------------------------------------------------------------+
| My Listings Dashboard                                      [ + List New Item ]    |
| Tabs: [ All (4) ] [ Active (2) ] [ Reserved (1) ] [ Completed (1) ]               |
|                                                                                   |
| [ListingRow: Teak Table | Channel: SELL | Status: AVAILABLE | [Edit] [Delete] ]   |
| [ListingRow: Study Desk | Channel: DONATE | Status: RESERVED  | [View Pickup] ]  |
+-----------------------------------------------------------------------------------+
```

- **Child Components**: `Navbar`, `TabHeader`, `ListingRow`, `Badge`, `Button`.
- **User Flow**: Switch status tabs -> Edit or delete active listings -> View active pickup progress.
- **Validation Rules**: Confirmation modal required before item deletion.
- **Responsive Behavior**: Table rows convert to stacked cards on mobile screens.
- **Accessibility Notes**: Tab items conform to ARIA tablist/tab panel roles.

---

### View 9: My Requests & Orders Page (`/my-requests`)

#### Wireframe Blueprint
```
+-----------------------------------------------------------------------------------+
| My Requests & Orders                                                              |
| Tabs: [ Purchases (1) ] [ NGO Claims (2) ] [ Disposal Bookings (1) ]               |
|                                                                                   |
| [ RequestCard: Teak Dining Table | Seller: Priya S. | Escrow: HELD ]             |
|   Status: Pickup Scheduled for Aug 1, 10:00 AM                                    |
|   [ View Logistics Tracker ] [ Cancel Request ]                                   |
+-----------------------------------------------------------------------------------+
```

- **Child Components**: `Navbar`, `TabHeader`, `RequestCard`, `PickupTracker`, `Button`.
- **User Flow**: Track order progress -> Open Socket.IO chat -> Download receipt/manifest upon completion.
- **Validation Rules**: N/A.
- **Responsive Behavior**: Responsive card layout with full-width action buttons on mobile.
- **Accessibility Notes**: Accessible modal for cancellation confirmations.

---

### View 10: Messages / Chat Page (`/messages`)

#### Wireframe Blueprint
```
+-----------------------------------------------------------------------------------+
| (LEFT: Conversation List)             | (RIGHT: Active Chat Window)               |
| [User: Hope Shelter NGO]              | Chat re: Solid Oak Study Table            |
| "Driver will arrive at 10 AM"         | ----------------------------------------- |
|                                       | NGO: Hi Priya, we can pick up tomorrow!   |
| [User: EcoCraft Recyclers]            | Priya: Great! The desk is disassembled.   |
| "Bid submitted for metal frame"       | ----------------------------------------- |
|                                       | [ Type message...               ] [SEND]  |
+-----------------------------------------------------------------------------------+
```

- **Child Components**: `Navbar`, `ConversationList`, `ChatWindow`, `MessageBubble`, `Input`, `Button`.
- **User Flow**: Select conversation -> View message history -> Type & send real-time Socket.IO message.
- **Validation Rules**: Empty message prevented.
- **Responsive Behavior**: On mobile (<768px), conversation list and active chat window toggle via back button.
- **Accessibility Notes**: New incoming messages announced via `aria-live="polite"`.

---

### View 11: User Profile & Settings Page (`/profile`)

#### Wireframe Blueprint
```
+-----------------------------------------------------------------------------------+
| User Profile & Settings                                                           |
| [ Avatar Upload ]  Priya Sharma (CUSTOMER)                                        |
|                                                                                   |
| Full Name             [ Priya Sharma                                     ]        |
| Phone Number          [ +91 98765 43210                                  ]        |
| Primary Address       [ 12 MG Road, Bengaluru, KA - 560001               ]        |
|                                                                                   |
|                       [  UPDATE PROFILE  ]                                        |
+-----------------------------------------------------------------------------------+
```

- **Child Components**: `Navbar`, `Input`, `AvatarUploader`, `Button`.
- **User Flow**: Edit contact details or address -> Save changes -> Toast confirmation appears.
- **Validation Rules**: Valid phone number format.
- **Responsive Behavior**: Form elements scale fluidly across viewports.
- **Accessibility Notes**: Success toast alerts utilize `role="status"`.

---

### View 12: Admin Portal & Verification Queue (`/admin`)

#### Wireframe Blueprint
```
+-----------------------------------------------------------------------------------+
| ADMIN PLATFORM OVERVIEW                                                           |
| [ 245.8 Tons Diverted ]   [ 48 Verified NGOs ]   [ 12 Recyclers ]   [ 8 Disposal ] |
+-----------------------------------------------------------------------------------+
| PARTNER VERIFICATION QUEUE                                                        |
| [ PartnerCard: Hope Shelter Foundation (NGO) ]                                    |
| Reg No: NGO-80G-99812 | Document: [80G_Cert.pdf (View)]                          |
| [  APPROVE PARTNER  ]    [  REJECT PARTNER  ]                                     |
+-----------------------------------------------------------------------------------+
```

- **Child Components**: `Navbar`, `ImpactChart`, `PartnerVerifyCard`, `Button`, `Modal`.
- **User Flow**: Admin reviews partner registration documents -> Click Approve/Reject -> Partner notified via email/app.
- **Validation Rules**: Rejection requires mandatory explanation notes.
- **Responsive Behavior**: Metrics cards collapse to 2x2 grid on tablet.
- **Accessibility Notes**: Document preview modal includes accessible close button (`Esc` key dismissible).

---

### View 13: NGO Partner Hub (`/ngo/hub`)

#### Wireframe Blueprint
```
+-----------------------------------------------------------------------------------+
| NGO PARTNER HUB — Hope Shelter Foundation                                         |
| +-------------------------------------------------------------------------------+ |
| | MY WISHLIST: [ + Add Item Need ] -> Seeking: Beds, Study Desks, Storage       | |
| +-------------------------------------------------------------------------------+ |
|                                                                                   |
| MATCHED DONATION LISTINGS NEAR YOU (Within 25 km)                                 |
| [ ListingCard: Study Desk (1.2km) | Donor: Priya S. | [ Claim Donation ] ]        |
| [ ListingCard: Bunk Bed (3.5km)   | Donor: Rahul M. | [ Claim Donation ] ]        |
+-----------------------------------------------------------------------------------+
```

- **Child Components**: `Navbar`, `WishlistManager`, `ListingCard`, `TaxReceiptButton`, `Button`.
- **User Flow**: Post item needs -> Platform auto-matches nearby donor listings -> Click Claim Donation -> Auto-generate 80G tax receipt upon pickup.
- **Validation Rules**: Wishlist items require category and quantity.
- **Responsive Behavior**: Wishlist manager stacks vertically on mobile.
- **Accessibility Notes**: Claim buttons clearly state target item in `aria-label` (e.g., `aria-label="Claim Study Desk donation from Priya"`).

---

### View 14: Recycler Partner Hub (`/recycler/hub`)

#### Wireframe Blueprint
```
+-----------------------------------------------------------------------------------+
| RECYCLER MATERIAL HUB — EcoCraft Timber & Metal                                   |
| Filter Feed by Material: [ All ] [ Timber/Wood ] [ Steel/Metal ] [ Foam/Fabric ]  |
|                                                                                   |
| AVAILABLE MATERIAL RECYCLING BATCHES                                              |
| [ MaterialCard: 5 Broken Wooden Bed Frames (Marathahalli - 5.8km) ]               |
| Est Timber Weight: ~150 kg | [ Submit Logistics Bid ]                             |
+-----------------------------------------------------------------------------------+
```

- **Child Components**: `Navbar`, `MaterialFilterPill`, `MaterialCard`, `BidModal`, `Button`.
- **User Flow**: Filter material feed by timber/metal -> Submit bulk pickup bid -> Track pickup route upon acceptance.
- **Validation Rules**: Bid amount must be non-negative.
- **Responsive Behavior**: Material cards grid converts to single column on mobile.
- **Accessibility Notes**: Material filter pills announce active selection via `aria-pressed`.

---

### View 15: Disposal Partner Hub (`/disposal/hub`)

#### Wireframe Blueprint
```
+-----------------------------------------------------------------------------------+
| DISPOSAL LOGISTICS HUB — CleanEarth EcoDisposal                                   |
| ACTIVE DISPOSAL PICKUP BOOKINGS                                                   |
|                                                                                   |
| [ BookingRow: Worn Recliner (Jayanagar) | Status: IN_TRANSIT ]                   |
|   [ Upload Zero-Landfill Manifest PDF ]  [ Mark Pickup Completed ]               |
+-----------------------------------------------------------------------------------+
```

- **Child Components**: `Navbar`, `BookingRow`, `FileUpload`, `ManifestUploader`, `Button`.
- **User Flow**: View assigned disposal pickups -> Complete transport -> Upload zero-landfill breakdown manifest certificate.
- **Validation Rules**: Manifest upload requires PDF/JPEG format (<5MB).
- **Responsive Behavior**: Table layout transforms into mobile touch-friendly cards.
- **Accessibility Notes**: File uploader provides clear keyboard focus outlines.

---

### View 16: Notifications Center (`/notifications`)

#### Wireframe Blueprint
```
+-----------------------------------------------------------------------------------+
| Notifications Center                                      [ Mark All as Read ]    |
|                                                                                   |
| 🟢 DONATION MATCH: Hope Shelter NGO accepted your Study Desk donation.            |
|    2 hours ago | [ View Logistics Details ]                                       |
|                                                                                   |
| 🟡 NEW OFFER: Rahul offered ₹14,000 for Solid Teak Dining Table.                  |
|    5 hours ago | [ Open Chat ]                                                    |
+-----------------------------------------------------------------------------------+
```

- **Child Components**: `Navbar`, `NotificationItem`, `Badge`, `Button`.
- **User Flow**: View unread notification list -> Click notification -> Redirected to relevant chat or pickup tracker.
- **Validation Rules**: N/A.
- **Responsive Behavior**: Notifications list occupies 100% width across all screens.
- **Accessibility Notes**: Unread items marked with `aria-unread="true"`.
