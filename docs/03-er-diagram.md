# ReHome Project - Production MySQL ER Diagram & Entity Relationships

This document details the production-ready **MySQL Entity Relationship (ER) Diagram** and explains every single entity, relationship, foreign key constraint, index, and design rationale for the **ReHome Project** (Furniture LifeCycle Platform).

---

## 📊 Entity Relationship (ER) Diagram

```mermaid
erDiagram
    users {
        BIGINT_UNSIGNED id PK
        VARCHAR name
        VARCHAR email UK
        VARCHAR password_hash
        ENUM role "CUSTOMER | NGO | RECYCLER | DISPOSAL_PARTNER | ADMIN"
        VARCHAR phone
        VARCHAR street
        VARCHAR city
        VARCHAR state
        VARCHAR zip_code
        VARCHAR country
        VARCHAR avatar_url
        TINYINT is_verified
        TINYINT is_suspended
        TIMESTAMP created_at
        TIMESTAMP updated_at
        DATETIME deleted_at
    }

    partners {
        BIGINT_UNSIGNED id PK
        BIGINT_UNSIGNED user_id FK, UK
        ENUM partner_type "NGO | RECYCLER | DISPOSAL_PARTNER"
        VARCHAR organization_name
        VARCHAR registration_number UK
        VARCHAR tax_exemption_no
        ENUM verification_status "PENDING | VERIFIED | REJECTED"
        TEXT verification_notes
        INT service_radius_km
        TEXT accepted_categories
        JSON documents_json
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    furniture {
        BIGINT_UNSIGNED id PK
        BIGINT_UNSIGNED owner_id FK
        VARCHAR title
        ENUM category
        TEXT description
        ENUM condition_state
        INT age_years
        ENUM action_type "SELL | DONATE | RECYCLE | DISPOSE"
        DECIMAL price
        ENUM status "AVAILABLE | RESERVED | COMPLETED | CANCELLED"
        VARCHAR material_type
        TINYINT requires_special_handling
        VARCHAR hazard_category
        DECIMAL latitude
        DECIMAL longitude
        VARCHAR address
        JSON images_json
        INT est_weight_kg
        INT co2_saved_estimate
        TIMESTAMP created_at
        TIMESTAMP updated_at
        DATETIME deleted_at
    }

    purchase_requests {
        BIGINT_UNSIGNED id PK
        BIGINT_UNSIGNED furniture_id FK
        BIGINT_UNSIGNED requester_id FK
        DECIMAL offered_price
        TEXT message
        ENUM status "PENDING | ACCEPTED | REJECTED | CANCELLED"
        ENUM payment_status "NOT_REQUIRED | ESCROW_HOLD | PAID_ON_PICKUP | RELEASED_TO_SELLER | REFUNDED"
        JSON payment_details_json
        TIMESTAMP created_at
        TIMESTAMP updated_at
        DATETIME deleted_at
    }

    pickup_schedules {
        BIGINT_UNSIGNED id PK
        BIGINT_UNSIGNED furniture_id FK
        BIGINT_UNSIGNED requester_id FK
        BIGINT_UNSIGNED partner_id FK
        DATE pickup_date
        ENUM time_slot "MORNING_9_12 | AFTERNOON_12_3 | EVENING_3_6"
        ENUM status "SCHEDULED | IN_TRANSIT | COMPLETED | CANCELLED"
        VARCHAR manifest_url
        VARCHAR tax_receipt_url
        TEXT notes
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    notifications {
        BIGINT_UNSIGNED id PK
        BIGINT_UNSIGNED user_id FK
        VARCHAR title
        TEXT message
        VARCHAR type
        TINYINT is_read
        VARCHAR link
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    reviews {
        BIGINT_UNSIGNED id PK
        BIGINT_UNSIGNED target_user_id FK
        BIGINT_UNSIGNED reviewer_id FK
        BIGINT_UNSIGNED furniture_id FK
        INT rating
        TEXT comment
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    conversations {
        BIGINT_UNSIGNED id PK
        BIGINT_UNSIGNED furniture_id FK
        TEXT last_message
        TIMESTAMP last_message_at
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    conversation_participants {
        BIGINT_UNSIGNED conversation_id PK, FK
        BIGINT_UNSIGNED user_id PK, FK
    }

    messages {
        BIGINT_UNSIGNED id PK
        BIGINT_UNSIGNED conversation_id FK
        BIGINT_UNSIGNED sender_id FK
        TEXT text
        TINYINT is_read
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    users ||--o| partners : "1:1 Accreditation"
    users ||--o{ furniture : "1:N Owns Furniture"
    users ||--o{ purchase_requests : "1:N Submits Escrow Offers"
    furniture ||--o{ purchase_requests : "1:N Receives Offers"
    furniture ||--o{ pickup_schedules : "1:N Logistics Pickup"
    users ||--o{ pickup_schedules : "1:N Requests Pickup"
    partners ||--o{ pickup_schedules : "1:N Fulfills Pickup"
    users ||--o{ notifications : "1:N Receives System Alerts"
    users ||--o{ reviews : "1:N Targets User Rating"
    users ||--o{ reviews : "1:N Writes Reviewer Rating"
    furniture ||--o{ reviews : "1:N Item Review"
    furniture ||--o{ conversations : "1:N Contextual Chat"
    conversations ||--o{ messages : "1:N Message Threads"
    users ||--o{ conversation_participants : "M:N Participates in Chat"
    conversations ||--o{ conversation_participants : "M:N Contains Chatters"
```

---

## 🔍 Detailed Relationship Explanations

### 1. `users` 1:1 `partners`
- **Relationship Type**: One-to-One (Optional)
- **Primary Key**: `users.id` -> Foreign Key: `partners.user_id` (`UNIQUE`)
- **Explanation**: A standard user account with role `NGO`, `RECYCLER`, or `DISPOSAL_PARTNER` is associated with exactly one organizational accreditation record (`partners`). Customer accounts do not have a partner record. Cascading deletes (`ON DELETE CASCADE`) ensure that deleting a partner user automatically purges their organization profile.

### 2. `users` 1:N `furniture`
- **Relationship Type**: One-to-Many
- **Primary Key**: `users.id` -> Foreign Key: `furniture.owner_id`
- **Explanation**: A user (seller, donor, or recycler) can create and list multiple furniture items (`furniture`). Every furniture item belongs to exactly one owner (`owner_id`).

### 3. `furniture` 1:N `purchase_requests` & `users` 1:N `purchase_requests`
- **Relationship Type**: One-to-Many / Compound Relationship
- **Primary Keys**: `furniture.id` & `users.id` -> Foreign Keys: `purchase_requests.furniture_id` & `purchase_requests.requester_id`
- **Explanation**: For listings under the `SELL` channel, multiple buyers (`requester_id`) can submit escrow purchase offers (`purchase_requests`) for a given furniture item (`furniture_id`). Tracks offered price, message, escrow hold state, and status.

### 4. `furniture` 1:N `pickup_schedules`, `users` 1:N `pickup_schedules`, `partners` 1:N `pickup_schedules`
- **Relationship Type**: Relational Join (Logistics Fulfilment)
- **Foreign Keys**: `pickup_schedules.furniture_id`, `pickup_schedules.requester_id`, `pickup_schedules.partner_id`
- **Explanation**: Coordinates pickup logistics for NGO donations, recycling feedstock collection, or eco-disposal bookings. Connects the target furniture item, the requesting user/NGO, and the fulfilling partner agency (`partners.id`).

### 5. `users` 1:N `notifications`
- **Relationship Type**: One-to-Many
- **Primary Key**: `users.id` -> Foreign Key: `notifications.user_id`
- **Explanation**: The notification engine dispatches system alerts, donation match notices, purchase offer updates, and pickup schedule reminders to individual users.

### 6. `users` (Target/Reviewer) & `furniture` 1:N `reviews`
- **Relationship Type**: One-to-Many
- **Foreign Keys**: `reviews.target_user_id`, `reviews.reviewer_id`, `reviews.furniture_id`
- **Explanation**: Enables two-way trust and reputation scoring. Users can review sellers/partners (`target_user_id`) following a completed transaction.

### 7. Real-Time Chat System (`conversations`, `conversation_participants`, `messages`)
- **Relationship Type**: Many-to-Many & One-to-Many
- **Explanation**: Users interact in real-time via Socket.IO chat threads. `conversations` optionally links to a target `furniture_id`. `conversation_participants` is a composite primary key join table (`conversation_id`, `user_id`) linking users to chat rooms. `messages` stores immutable chat history per conversation.
