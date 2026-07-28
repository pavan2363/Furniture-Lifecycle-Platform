# Phase 2: System Design & Architecture Specification

**Platform Name**: Furniture LifeCycle  
**Document Target**: High-level Architecture, Component Layering, RBAC Matrix, API Strategy, and Security Hardening Guidelines.

---

## 1. High-Level System Architecture

The **Furniture LifeCycle Platform** uses a modern, modular architecture. The core application comprises a React + Vite Single Page Application (SPA), a Node.js/Express REST API server connected to MongoDB Atlas, Cloudinary for asset storage, and Socket.IO for real-time chat and pickup tracking. An isolated Python/FastAPI AI microservice connects to the backend API for condition assessment and routing recommendations.

### System Topology Diagram

```mermaid
graph TD
    subgraph Client Layer
        A[React + Vite Web App] -->|HTTPS REST API| B[Express API Gateway]
        A -->|WSS WebSockets| C[Socket.IO Realtime Server]
    end

    subgraph Backend Layer [/server]
        B --> D[Auth & RBAC Middleware]
        D --> E[Routes Layer]
        E --> F[Controllers Layer]
        F --> G[Services Layer]
        G --> H[Mongoose ODM Models]
    end

    subgraph Data & Storage Layer
        H -->|Queries/Persistence| I[(MongoDB Atlas)]
        G -->|Image Uploads| J[Cloudinary CDN]
        G -->|Transaction Emails| K[Resend / Nodemailer]
    end

    subgraph External Integrations
        A -->|Geocoding & Maps| L[Mapbox / Google Maps API]
        F -->|Payment Escrow Hold| M[Razorpay / Stripe API]
    end

    subgraph Future AI Service Microservice [/ai-service]
        B -.->|Internal HTTP/gRPC| N[Python FastAPI AI Microservice]
        N -.->|Condition Detection| O[YOLOv8 + OpenCV Model]
    end
```

---

## 2. Frontend Architecture & State Management Boundaries

### Folder Structure (`/client`)

```
client/src/
├── assets/                  # Static assets (logos, fallback images)
├── components/              # Modular, reusable UI components
│   ├── common/              # Buttons, Cards, Inputs, Modals, Badges
│   ├── layout/              # Navbar, Sidebar, Footer, LayoutWrappers
│   ├── listing/             # ListingCard, ChannelBadge, ConditionSelector
│   └── chat/                # ChatWindow, MessageBubble, PickupTracker
├── context/                 # React Context providers (AuthContext, SocketContext)
├── hooks/                   # Custom hooks (useAuth, useSocket, useGeoLocation)
├── pages/                   # Top-level route pages
│   ├── auth/                # Login, Register, ProfileSetup
│   ├── customer/            # Dashboard, CreateListing, ListingDetails, MyOrders
│   ├── ngo/                 # WishlistManager, MatchedDonations, TaxReceipts
│   ├── recycler/            # MaterialFeed, BulkPickupBids
│   ├── disposal/            # BookingRequests, ManifestUpload
│   └── admin/               # VerificationQueue, SystemAnalytics, UserManagement
├── services/                # Axios API client modules
│   ├── api.js               # Centralized Axios instance with interceptors
│   ├── authService.js       # Auth & Profile API calls
│   ├── listingService.js    # Listing CRUD & Channel queries
│   └── pickupService.js     # Pickup booking & manifest uploads
├── utils/                   # Helper functions (currency formatters, date formatters)
├── App.jsx                  # Main Router & Route Guards
├── main.jsx                 # Entrypoint
└── index.css                # Tailwind directives & CSS variables
```

### State Management Boundaries

To prevent state synchronization bugs and bloated global contexts, state is strictly scoped across three tiers:

```mermaid
flowchart LR
    subgraph Local Component State
        A["React.useState() / React.useReducer()"]
        A1["Form inputs, modal open/close, active tab selections"]
    end

    subgraph Global Application State
        B["React Context API"]
        B1["User Auth Session, Active Role, Theme, Socket Connection"]
    end

    subgraph Server Async Data Cache
        C["TanStack React Query / Axios Cache"]
        C1["Listings, NGO wishlist items, Pickup status, Chat history"]
    end

    A -->|Renders UI| Component
    B -->|Provides Auth/Socket| Component
    C -->|Provides Server Data| Component
```

1. **Transient UI State**: Handled locally via `useState` / `useReducer` (e.g., form field inputs, active tab, modal visibility).
2. **Global Application State**: Handled via React Context (`AuthContext` for user session/role, `SocketContext` for WebSocket instance).
3. **Server Data Cache**: Handled via TanStack React Query / Axios cache (e.g., listing feeds, matched donations, active pickup manifests) ensuring automatic revalidation on state updates.

---

## 3. Backend Architecture (Layered Model)

The `/server` codebase implements a strict 4-tier layered architecture: `Routes` → `Controllers` → `Services` → `Models`.

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Route as Express Route
    participant MW as Auth & RBAC Middleware
    participant Ctrl as Controller
    participant Svc as Service Layer
    participant Model as Mongoose Model
    participant DB as MongoDB Atlas

    User->>Route: POST /api/v1/listings (with Bearer Token)
    Route->>MW: Verify JWT & User Role
    MW-->>Route: Authenticated User (Req.user)
    Route->>Ctrl: invoke createListingController(req, res)
    Ctrl->>Ctrl: Validate Request Body (Zod Schema)
    Ctrl->>Svc: invoke ListingService.createListing(payload, userId)
    Svc->>Model: new Listing(payload).save()
    Model->>DB: insertOne(doc)
    DB-->>Model: Created Document
    Model-->>Svc: Listing Instance
    Svc-->>Ctrl: Processed Listing Data
    Ctrl-->>User: 201 Created Envelope Response
```

### Responsibility Breakdown
- **Routes Layer** (`src/routes/`): Defines endpoints, HTTP verbs, and mounts middleware chains (`authenticateJWT`, `authorizeRoles`, `upload.array()`).
- **Middlewares Layer** (`src/middlewares/`): Enforces authentication, RBAC authorization, rate limiting, and Zod body validation.
- **Controllers Layer** (`src/controllers/`): Handles HTTP request parsing, status codes, and delegates business logic to services.
- **Services Layer** (`src/services/`): Encapsulates pure business logic (e.g., matching item materials with NGO wishlists, calculating disposal fees).
- **Models Layer** (`src/models/`): Mongoose schemas defining data types, validation rules, indexes, and instance methods.

---

## 4. Authentication & Authorization Flow

Authentication uses a stateless **JSON Web Token (JWT)** strategy with short-lived Access Tokens and HTTP-Only Refresh Tokens.

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant AuthAPI as Auth Controller
    participant JWT as JWT Engine
    participant DB as MongoDB (Users)

    Note over Client, DB: 1. User Login Phase
    Client->>AuthAPI: POST /api/v1/auth/login { email, password }
    AuthAPI->>DB: findOne({ email })
    DB-->>AuthAPI: User Document (with hashed password)
    AuthAPI->>AuthAPI: bcrypt.compare(password, user.passwordHash)
    
    alt Password Valid
        AuthAPI->>JWT: Generate AccessToken (exp: 15m) & RefreshToken (exp: 7d)
        AuthAPI-->>Client: 200 OK { accessToken, user } + Set Cookie (refreshToken)
    else Password Invalid
        AuthAPI-->>Client: 401 Unauthorized { message: "Invalid credentials" }
    end

    Note over Client, DB: 2. Authenticated Request Phase
    Client->>AuthAPI: GET /api/v1/listings/my-listings (Header: Bearer AccessToken)
    AuthAPI->>JWT: Verify AccessToken
    JWT-->>AuthAPI: Decoded Payload { userId, role }
    AuthAPI-->>Client: 200 OK Data Response
```

---

## 5. Role-Based Access Control (RBAC) Matrix

The system governs access across **5 distinct roles**:
1. `CUSTOMER` (Sellers, Buyers, Donors)
2. `NGO` (Donation receivers)
3. `RECYCLER` (Raw material processing partners)
4. `DISPOSAL_PARTNER` (Zero-landfill logistics partners)
5. `ADMIN` (Platform moderators and verification officers)

### Matrix Table

| API Endpoint Endpoint | HTTP Method | Public | Customer | NGO | Recycler | Disposal Partner | Admin | Description |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| `/api/v1/auth/register` | `POST` | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | User Registration |
| `/api/v1/auth/login` | `POST` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | User Authentication |
| `/api/v1/auth/me` | `GET` | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | Current User Profile |
| `/api/v1/listings` | `GET` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | Browse Active Listings |
| `/api/v1/listings` | `POST` | ❌ | ✅ | ❌ | ❌ | ❌ | ✅ | Create New Listing |
| `/api/v1/listings/:id` | `PUT/PATCH` | ❌ | Owner | ❌ | ❌ | ❌ | ✅ | Edit Listing Details |
| `/api/v1/listings/:id` | `DELETE` | ❌ | Owner | ❌ | ❌ | ❌ | ✅ | Delete Listing |
| `/api/v1/donations/wishlist` | `GET` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | View NGO Needs |
| `/api/v1/donations/wishlist` | `POST` | ❌ | ❌ | ✅ | ❌ | ❌ | ✅ | Post NGO Wishlist Need |
| `/api/v1/donations/receipt/:id`| `GET` | ❌ | Donor | ✅ | ❌ | ❌ | ✅ | Download Tax Receipt PDF |
| `/api/v1/recycling/feed` | `GET` | ❌ | ❌ | ❌ | ✅ | ❌ | ✅ | Raw Material Feeds |
| `/api/v1/recycling/bid` | `POST` | ❌ | ❌ | ❌ | ✅ | ❌ | ✅ | Bid for Recycling Batch |
| `/api/v1/disposal/calculate` | `POST` | ❌ | ✅ | ✅ | ❌ | ✅ | ✅ | Eco-Disposal Fee Quote |
| `/api/v1/disposal/booking` | `POST` | ❌ | ✅ | ❌ | ❌ | ✅ | ✅ | Book Eco-Disposal Pickup |
| `/api/v1/disposal/manifest` | `POST` | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ | Upload Zero-Landfill Cert |
| `/api/v1/pickups/:id/status` | `PATCH` | ❌ | ❌ | Receiver| Recycler| Disposal | ✅ | Update Logistics Pipeline |
| `/api/v1/chat/rooms` | `GET/POST` | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | Socket.IO Chat Rooms |
| `/api/v1/admin/partners/verify`| `PATCH` | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | Approve Partner Accreditation |
| `/api/v1/admin/impact-stats` | `GET` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | Global Landfill Metrics |

*Legend: ✅ Allowed | ❌ Forbidden | Owner/Donor/Receiver: Allowed only if user ID matches entity ownership.*

---

## 6. API Strategy & Standards

### URL Conventions
- Base URL: `http://localhost:5000/api/v1`
- Use plural nouns for resources: `/listings`, `/pickups`, `/partners`.
- Nested resources for sub-entities: `/api/v1/listings/:id/comments`.

### Standardized Response Envelope Format

All API responses follow a strict envelope structure:

#### Success Response Envelope (`200 OK`, `201 Created`)
```json
{
  "success": true,
  "message": "Listing created successfully",
  "data": {
    "_id": "65b28a9f1c9d2e0012345678",
    "title": "Solid Oak Dining Table",
    "category": "Tables",
    "dispositionChannel": "DONATE",
    "condition": "GOOD",
    "status": "AVAILABLE",
    "createdAt": "2026-07-28T14:45:00.000Z"
  },
  "pagination": null
}
```

#### Error Response Envelope (`400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`)
```json
{
  "success": false,
  "message": "Validation Failed",
  "errors": [
    {
      "field": "price",
      "message": "Price is required when listing under SELL channel"
    }
  ],
  "stack": null
}
```

---

## 7. Production Security Checklist

The application includes multi-layered security controls to protect against common web vulnerabilities (OWASP Top 10):

- [x] **JWT Authentication**: Short-lived Access Tokens (15m) + HTTP-Only Refresh Tokens (7d).
- [x] **Password Protection**: Passwords salted and hashed using `bcrypt` (cost factor 10).
- [x] **Strict RBAC Middleware**: Every non-public endpoint checks `req.user.role` against authorized role arrays.
- [x] **Input Validation**: Request body and query params sanitized using **Zod** schemas before reaching controllers.
- [x] **Rate Limiting**: `express-rate-limit` limits authentication routes to 5 requests per 15-minute window; general API limited to 100 requests per 15-minute window.
- [x] **HTTP Header Security**: `helmet` middleware installed to strip `X-Powered-By`, enable XSS filtering, prevent MIME sniffing, and enforce HSTS.
- [x] **CORS Configuration**: Restricts origin explicitly to trusted frontend domain (`http://localhost:5173`).
- [x] **File Upload Protection**: Multer configured with MIME type validation (allowing only `image/jpeg`, `image/png`, `image/webp`) and strict 5MB size limit per file.
