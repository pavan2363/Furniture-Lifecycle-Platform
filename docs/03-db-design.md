# Phase 3: Database Design & Mongoose Schemas

**Platform Name**: Furniture LifeCycle  
**Database**: MongoDB Atlas  
**ODM**: Mongoose  
**Geospatial Support**: GeoJSON 2dsphere indexing for location radius filtering.

---

## 1. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    USER ||--o{ FURNITURE : "owns"
    USER ||--o| PARTNER : "accreditation"
    USER ||--o{ PURCHASE_REQUEST : "makes"
    USER ||--o{ REVIEW : "writes/receives"
    USER ||--o{ NOTIFICATION : "receives"
    USER ||--o{ CONVERSATION : "participates"
    
    PARTNER ||--o{ PICKUP_SCHEDULE : "fulfills"

    FURNITURE ||--o{ PURCHASE_REQUEST : "receives requests"
    FURNITURE ||--o{ PICKUP_SCHEDULE : "scheduled for pickup"
    FURNITURE ||--o{ CONVERSATION : "subject of chat"

    CONVERSATION ||--o{ MESSAGE : "contains"
```

---

## 2. Collections & Schema Breakdown

### 2.1 `Users` Collection
Stores authentication profiles and contact details for all 5 roles (`CUSTOMER`, `NGO`, `RECYCLER`, `DISPOSAL_PARTNER`, `ADMIN`).

| Field | Type | Validation / Options | Description |
| :--- | :--- | :--- | :--- |
| `_id` | ObjectId | Auto-generated | Primary Key |
| `name` | String | Required, Trimmed | Full name or contact name |
| `email` | String | Required, Unique, Lowercase | Account email address |
| `passwordHash`| String | Required, `select: false` | Hashed password (bcrypt) |
| `role` | String | Enum: `['CUSTOMER', 'NGO', 'RECYCLER', 'DISPOSAL_PARTNER', 'ADMIN']` | System access role |
| `phone` | String | Optional | Contact phone number |
| `address` | Object | `{ street, city, state, zipCode, country }` | User billing/pickup address |
| `avatarUrl` | String | Default URL | User profile picture |
| `isVerified` | Boolean| Default: `false` | Email/identity verification state |
| `createdAt` | Date | Auto Timestamp | Creation timestamp |

---

### 2.2 `Partners` Collection
Stores accreditation metadata for NGOs, Recyclers, and Disposal Partners.

| Field | Type | Validation / Options | Description |
| :--- | :--- | :--- | :--- |
| `_id` | ObjectId | Auto-generated | Primary Key |
| `userId` | ObjectId | Required, Ref: `User`, Unique | Link to parent User account |
| `partnerType` | String | Enum: `['NGO', 'RECYCLER', 'DISPOSAL_PARTNER']` | Partner category |
| `organizationName` | String | Required | Official organization name |
| `registrationNumber` | String | Required | Tax ID / Non-profit registration |
| `taxExemptionNo` | String | Optional | 80G / 12A tax exemption number |
| `verificationStatus` | String | Enum: `['PENDING', 'VERIFIED', 'REJECTED']` | Admin accreditation status |
| `documents` | Array | Objects: `{ title, url, uploadedAt }` | Uploaded accreditation proofs |
| `serviceRadiusKm` | Number | Default: `25` | Operational pickup radius |
| `acceptedCategories` | Array | Strings | Categories handled by partner |

---

### 2.3 `Furniture` Collection (Core Listing)
Stores item attributes, GeoJSON location coordinates, 4-channel disposition routing, and CO2 sustainability impact metrics.

| Field | Type | Validation / Options | Description |
| :--- | :--- | :--- | :--- |
| `_id` | ObjectId | Auto-generated | Primary Key |
| `title` | String | Required, Max 120 chars | Item headline |
| `category` | String | Enum: `['Chairs & Seating', 'Tables & Desks', 'Sofas & Couches', 'Beds & Mattresses', 'Storage & Cabinets', 'Outdoor', 'Decor & Others']` | Category taxonomy |
| `description` | String | Required | Detailed description |
| `condition` | String | Enum: `['LIKE_NEW', 'GOOD', 'FAIR', 'DAMAGED_FOR_PARTS']` | Physical state |
| `ageYears` | Number | Min: `0` | Estimated age in years |
| `images` | Array | Required (Min 1 URL) | Cloudinary image URLs |
| `location` | GeoJSON | `{ type: 'Point', coordinates: [lng, lat], address }` | GeoJSON 2dsphere location |
| `ownerId` | ObjectId | Required, Ref: `User` | Listing owner |
| `actionType` | String | Enum: `['SELL', 'DONATE', 'RECYCLE', 'DISPOSE']` | Selected disposition channel |
| `price` | Number | Required if `actionType === 'SELL'` | Listing price (INR/USD) |
| `status` | String | Enum: `['AVAILABLE', 'RESERVED', 'COMPLETED', 'CANCELLED']` | Lifecycle status |
| `sustainabilityImpact`| Object | `{ estWeightKg, co2SavedEstimate }` | Estimated weight & CO2 impact |

---

### 2.4 `PurchaseRequests` Collection
Tracks buyer offers for `SELL` items and claims for `DONATE` items.

| Field | Type | Validation / Options | Description |
| :--- | :--- | :--- | :--- |
| `furnitureId` | ObjectId | Required, Ref: `Furniture` | Targeted furniture item |
| `requesterId` | ObjectId | Required, Ref: `User` | Interested buyer/partner |
| `offeredPrice`| Number | Optional | Counter-offer amount |
| `status` | String | Enum: `['PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED']` | Request status |
| `paymentStatus`| String | Enum: `['NOT_REQUIRED', 'ESCROW_HOLD', 'PAID_ON_PICKUP', 'RELEASED_TO_SELLER', 'REFUNDED']` | Escrow state |

---

### 2.5 `PickupSchedules` Collection
Manages physical logistics, driver slots, zero-landfill manifests, and NGO tax receipts.

| Field | Type | Validation / Options | Description |
| :--- | :--- | :--- | :--- |
| `furnitureId` | ObjectId | Required, Ref: `Furniture` | Item being transported |
| `requesterId` | ObjectId | Required, Ref: `User` | Receiving user/partner |
| `partnerId` | ObjectId | Optional, Ref: `Partner` | Assigned transport partner |
| `pickupDate` | Date | Required | Scheduled pickup date |
| `timeSlot` | String | Enum: `['MORNING_9_12', 'AFTERNOON_12_3', 'EVENING_3_6']` | Time slot window |
| `status` | String | Enum: `['SCHEDULED', 'IN_TRANSIT', 'COMPLETED', 'CANCELLED']` | Transport status |
| `manifestUrl` | String | Optional URL | Zero-landfill disposal manifest |
| `taxReceiptUrl` | String | Optional URL | Automated 80G tax receipt PDF |

---

## 3. Indexing Strategy

To guarantee low latency (<50ms query execution) across spatial and channel filters, the following indexes are compiled on startup:

### 1. Geospatial 2dsphere Index
```javascript
furnitureSchema.index({ location: '2dsphere' });
```
- **Use Case**: Enables Mapbox/Google Maps distance queries (e.g., finding all available donations within 15km of an NGO's location using `$nearSphere` or `$geoWithin`).

### 2. Action & Status Compound Index
```javascript
furnitureSchema.index({ actionType: 1, status: 1 });
```
- **Use Case**: Accelerates channel specific queries (e.g., fetching all `actionType: "DONATE"` listings with `status: "AVAILABLE"`).

### 3. User Listing Compound Index
```javascript
furnitureSchema.index({ ownerId: 1, createdAt: -1 });
```
- **Use Case**: Fast retrieval of a user's active/past listings sorted by date.
