-- ============================================================================
-- REHOME PROJECT - PRODUCTION SAMPLE DML SEED DATA (seed.sql)
-- Populates realistic initial sample data for Users, Partners, Furniture,
-- Purchase Requests, Pickup Schedules, Notifications, and Reviews.
-- ============================================================================

USE rehome_db;

SET FOREIGN_KEY_CHECKS = 0;

-- 1. SEED USERS
TRUNCATE TABLE users;
INSERT INTO users (id, name, email, password_hash, role, phone, street, city, state, zip_code, country, is_verified, is_suspended) VALUES
(1, 'System Admin', 'admin@rehome.org', '$2a$10$WjXjU6sO.VvK79hH9hZt3.4J5gJ3kK5lM6nO7pQ8rS9tU0vW1xY2z', 'ADMIN', '+91 9876543210', '1 MG Road', 'Bengaluru', 'Karnataka', '560001', 'India', 1, 0),
(2, 'Rahul Sharma', 'rahul.sharma@example.com', '$2a$10$WjXjU6sO.VvK79hH9hZt3.4J5gJ3kK5lM6nO7pQ8rS9tU0vW1xY2z', 'CUSTOMER', '+91 9876543211', 'Flat 302, Green Avenue, Indiranagar', 'Bengaluru', 'Karnataka', '560038', 'India', 1, 0),
(3, 'Priya Patel', 'priya.patel@example.com', '$2a$10$WjXjU6sO.VvK79hH9hZt3.4J5gJ3kK5lM6nO7pQ8rS9tU0vW1xY2z', 'CUSTOMER', '+91 9876543212', 'Villa 14, Palm Meadows, Whitefield', 'Bengaluru', 'Karnataka', '560066', 'India', 1, 0),
(4, 'Asha Shelter NGO', 'contact@ashashelter.org', '$2a$10$WjXjU6sO.VvK79hH9hZt3.4J5gJ3kK5lM6nO7pQ8rS9tU0vW1xY2z', 'NGO', '+91 9876543213', '12 NGO Colony, Koramangala', 'Bengaluru', 'Karnataka', '560095', 'India', 1, 0),
(5, 'EcoCraft Steel Recyclers', 'ops@ecocraftrecycling.com', '$2a$10$WjXjU6sO.VvK79hH9hZt3.4J5gJ3kK5lM6nO7pQ8rS9tU0vW1xY2z', 'RECYCLER', '+91 9876543214', 'Plot 45, Peenya Industrial Area', 'Bengaluru', 'Karnataka', '560058', 'India', 1, 0),
(6, 'CleanEarth Zero-Landfill', 'info@cleanearthdisposal.com', '$2a$10$WjXjU6sO.VvK79hH9hZt3.4J5gJ3kK5lM6nO7pQ8rS9tU0vW1xY2z', 'DISPOSAL_PARTNER', '+91 9876543215', 'Yard 9, Electronic City Phase 2', 'Bengaluru', 'Karnataka', '560100', 'India', 1, 0);

-- 2. SEED PARTNERS (1:1 with users 4, 5, 6)
TRUNCATE TABLE partners;
INSERT INTO partners (id, user_id, partner_type, organization_name, registration_number, tax_exemption_no, verification_status, verification_notes, service_radius_km, accepted_categories, documents_json) VALUES
(1, 4, 'NGO', 'Asha Shelter Foundation', 'NGO-REG-80G-2024-001', '80G-EXEMPT-999', 'VERIFIED', 'Verified 80G tax registration certificate and shelter premises.', 30, '["Chairs & Seating", "Tables & Desks", "Beds & Mattresses", "Storage & Cabinets"]', '[{"title": "80G Certificate", "url": "https://cdn.rehome.org/docs/80g_asha.pdf"}]'),
(2, 5, 'RECYCLER', 'EcoCraft Steel Recyclers Ltd', 'REC-PERMIT-KA-554', NULL, 'VERIFIED', 'Approved metal & wood industrial feedstock extraction facility.', 50, '["Tables & Desks", "Beds & Mattresses", "Storage & Cabinets"]', '[{"title": "KSPCB Recycling Permit", "url": "https://cdn.rehome.org/docs/kspcb_permit.pdf"}]'),
(3, 6, 'DISPOSAL_PARTNER', 'CleanEarth Zero-Landfill Fleet', 'DISP-HAZMAT-KA-771', NULL, 'VERIFIED', 'Certified zero-landfill incineration and hazardous sorting fleet.', 40, '["Sofas & Couches", "Outdoor", "Decor & Others"]', '[{"title": "Zero-Landfill Certification", "url": "https://cdn.rehome.org/docs/zero_landfill_cert.pdf"}]');

-- 3. SEED FURNITURE LISTINGS
TRUNCATE TABLE furniture;
INSERT INTO furniture (id, owner_id, title, category, description, condition_state, age_years, action_type, price, status, material_type, requires_special_handling, hazard_category, latitude, longitude, address, images_json, est_weight_kg, co2_saved_estimate) VALUES
(1, 2, 'Solid Teak Wood Dining Table', 'Tables & Desks', 'Handcrafted 6-seater teak dining table in pristine condition.', 'LIKE_NEW', 2, 'SELL', 18500.00, 'AVAILABLE', 'wood', 0, NULL, 12.971600, 77.594600, '12 MG Road, Indiranagar, Bengaluru - 560038', '["https://images.unsplash.com/photo-1615066390971-03e4e1c36ddf?auto=format&fit=crop&w=800&q=80"]', 35, 70),
(2, 3, 'Ergonomic Mesh Office Chair', 'Chairs & Seating', 'Fully adjustable lumbar support office chair, perfect for WFH setup.', 'GOOD', 1, 'SELL', 4500.00, 'AVAILABLE', 'plastic', 0, NULL, 12.969800, 77.750000, 'Palm Meadows, Whitefield, Bengaluru - 560066', '["https://images.unsplash.com/photo-1580481072645-022f9a6d8310?auto=format&fit=crop&w=800&q=80"]', 14, 28),
(3, 2, 'Wooden Bookcase for Community Shelter', 'Storage & Cabinets', 'Sturdy 4-tier wooden bookshelf available for NGO donation.', 'GOOD', 3, 'DONATE', NULL, 'AVAILABLE', 'wood', 0, NULL, 12.971600, 77.594600, '12 MG Road, Indiranagar, Bengaluru - 560038', '["https://images.unsplash.com/photo-1594620302200-9a762244a156?auto=format&fit=crop&w=800&q=80"]', 22, 48),
(4, 3, 'Scrap Iron & Steel Metal Bed Frame', 'Beds & Mattresses', 'Damaged iron king bed frame suitable for metal feedstock recycling.', 'DAMAGED_FOR_PARTS', 8, 'RECYCLE', NULL, 'AVAILABLE', 'metal', 0, NULL, 12.969800, 77.750000, 'Palm Meadows, Whitefield, Bengaluru - 560066', '["https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=80"]', 40, 60),
(5, 2, 'Water Damaged Mouldy Fabric Couch', 'Sofas & Couches', 'Severely damaged L-shaped sofa requiring eco-disposal & sanitation.', 'DAMAGED_FOR_PARTS', 10, 'DISPOSE', NULL, 'AVAILABLE', 'fabric', 1, 'Bio-hazard / Mould Contamination', 12.971600, 77.594600, '12 MG Road, Indiranagar, Bengaluru - 560038', '["https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80"]', 45, 23);

-- 4. SEED PURCHASE REQUESTS (Escrow Offers)
TRUNCATE TABLE purchase_requests;
INSERT INTO purchase_requests (id, furniture_id, requester_id, offered_price, message, status, payment_status, payment_details_json) VALUES
(1, 1, 3, 17500.00, 'Hi Rahul, I would like to buy your teak dining table. Offering ₹17,500.', 'PENDING', 'ESCROW_HOLD', '{"razorpayOrderId": "order_N8x2y1z9", "razorpayPaymentId": "pay_P9a8b7c6", "securedAt": "2026-07-28T10:00:00Z"}');

-- 5. SEED PICKUP SCHEDULES
TRUNCATE TABLE pickup_schedules;
INSERT INTO pickup_schedules (id, furniture_id, requester_id, partner_id, pickup_date, time_slot, status, manifest_url, tax_receipt_url, notes) VALUES
(1, 3, 4, 1, '2026-07-30', 'MORNING_9_12', 'SCHEDULED', 'https://cdn.rehome.org/manifests/manifest_3.pdf', 'https://cdn.rehome.org/receipts/80g_receipt_3.pdf', 'Doorstep pickup confirmed by Asha Shelter team.');

-- 6. SEED NOTIFICATIONS
TRUNCATE TABLE notifications;
INSERT INTO notifications (id, user_id, title, message, type, is_read, link) VALUES
(1, 2, 'New Purchase Offer Received!', 'Priya Patel submitted an offer of ₹17,500 for your Solid Teak Wood Dining Table.', 'PURCHASE_OFFER', 0, '/purchase-requests'),
(2, 3, 'Escrow Payment Confirmed!', 'Your escrow payment of ₹17,500 is locked safely in Escrow Hold.', 'PURCHASE_OFFER', 1, '/purchase-requests'),
(3, 4, 'Donation Claim Approved!', 'Pickup scheduled for Wooden Bookcase on 30th July (Morning Slot).', 'PICKUP_SCHEDULED', 0, '/donations');

-- 7. SEED REVIEWS
TRUNCATE TABLE reviews;
INSERT INTO reviews (id, target_user_id, reviewer_id, furniture_id, rating, comment) VALUES
(1, 2, 3, 1, 5, 'Rahul was extremely polite and prompt. The teak table was exactly as described! Excellent escrow transaction.');

SET FOREIGN_KEY_CHECKS = 1;
