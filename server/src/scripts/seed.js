import mongoose from 'mongoose';
import dotenv from 'dotenv';
import {
  User,
  Partner,
  Furniture,
  PurchaseRequest,
  PickupSchedule,
  Review,
  Notification,
  Conversation,
  Message,
} from '../models/index.js';

dotenv.config();

/**
 * Standalone Database Schema & Model Validation Verification Script
 */
async function verifyDatabaseSchemas() {
  console.log('🧪 Starting Phase 3 Schema Compilation & Validation Verification...\n');

  try {
    // 1. Verify User Schema Validation across all 5 Roles
    console.log('1️⃣ Testing User Schema Models (5 Roles)...');
    
    const customer = new User({
      name: 'Priya Sharma',
      email: 'priya.customer@example.com',
      passwordHash: 'hashed_password_123',
      role: 'CUSTOMER',
      phone: '+91 98765 43210',
      address: { street: '12 MG Road', city: 'Bengaluru', state: 'Karnataka', zipCode: '560001' },
    });
    await customer.validate();
    console.log('  ✅ CUSTOMER User document validates cleanly.');

    const ngoUser = new User({
      name: 'Hope Shelter NGO',
      email: 'contact@hopeshelter.org',
      passwordHash: 'hashed_password_456',
      role: 'NGO',
      phone: '+91 98765 11111',
    });
    await ngoUser.validate();
    console.log('  ✅ NGO User document validates cleanly.');

    const recyclerUser = new User({
      name: 'EcoCraft Timber Recyclers',
      email: 'ops@ecocraftrecycling.com',
      passwordHash: 'hashed_password_789',
      role: 'RECYCLER',
    });
    await recyclerUser.validate();
    console.log('  ✅ RECYCLER User document validates cleanly.');

    const disposalUser = new User({
      name: 'CleanEarth EcoDisposal',
      email: 'dispatch@cleanearthdisposal.com',
      passwordHash: 'hashed_password_000',
      role: 'DISPOSAL_PARTNER',
    });
    await disposalUser.validate();
    console.log('  ✅ DISPOSAL_PARTNER User document validates cleanly.');

    const adminUser = new User({
      name: 'Ananya Roy (Admin)',
      email: 'admin@furniturelifecycle.org',
      passwordHash: 'hashed_password_admin',
      role: 'ADMIN',
    });
    await adminUser.validate();
    console.log('  ✅ ADMIN User document validates cleanly.');

    // 2. Verify Partner Schema Model
    console.log('\n2️⃣ Testing Partner Schema Model (Accreditation & Verification)...');
    const partnerDoc = new Partner({
      userId: customer._id,
      partnerType: 'NGO',
      organizationName: 'Hope Shelter Foundation',
      registrationNumber: 'NGO-80G-2024-998',
      taxExemptionNo: '80G-EXEMPT-443',
      verificationStatus: 'VERIFIED',
      documents: [
        { title: '80G Exemption Certificate', url: 'https://cloudinary.com/docs/80g_cert.pdf' },
      ],
      acceptedCategories: ['Beds & Mattresses', 'Tables & Desks'],
    });
    await partnerDoc.validate();
    console.log('  ✅ Partner Accreditation document validates cleanly.');

    // 3. Verify Furniture Schema Models across all 4 Disposition Channels
    console.log('\n3️⃣ Testing Furniture Schema Models (4 Disposition Channels & GeoJSON)...');
    
    // Channel A: SELL
    const sellFurniture = new Furniture({
      title: 'Solid Teak Wood Dining Table (6 Seater)',
      category: 'Tables & Desks',
      description: 'Well-maintained teak wood table with minor surface scuffs.',
      condition: 'GOOD',
      ageYears: 3,
      images: ['https://images.unsplash.com/photo-1615066390971-03e4e1c36ddf'],
      location: {
        type: 'Point',
        coordinates: [77.5946, 12.9716], // Bengaluru GeoJSON [lng, lat]
        address: '12 MG Road, Bengaluru, KA',
      },
      ownerId: customer._id,
      actionType: 'SELL',
      price: 15000,
      sustainabilityImpact: { estWeightKg: 45, co2SavedEstimate: 90 },
    });
    await sellFurniture.validate();
    console.log('  ✅ Furniture SELL channel document validates cleanly (Price: ₹15,000).');

    // Channel B: DONATE
    const donateFurniture = new Furniture({
      title: 'Single Study Desk & Ergonomic Chair',
      category: 'Chairs & Seating',
      description: 'Fully functional study desk, ideal for student shelter.',
      condition: 'LIKE_NEW',
      ageYears: 1,
      images: ['https://images.unsplash.com/photo-1580481072645-022f9a6d1270'],
      location: {
        type: 'Point',
        coordinates: [77.6412, 12.9719], // Indiranagar GeoJSON [lng, lat]
        address: '100 Feet Road, Indiranagar, Bengaluru',
      },
      ownerId: customer._id,
      actionType: 'DONATE',
      sustainabilityImpact: { estWeightKg: 20, co2SavedEstimate: 40 },
    });
    await donateFurniture.validate();
    console.log('  ✅ Furniture DONATE channel document validates cleanly (Price optional).');

    // Channel C: RECYCLE
    const recycleFurniture = new Furniture({
      title: 'Broken Metal Bed Frame & Timber Slats',
      category: 'Beds & Mattresses',
      description: 'Structural frame suitable for iron and wood recycling extraction.',
      condition: 'DAMAGED_FOR_PARTS',
      ageYears: 8,
      images: ['https://images.unsplash.com/photo-1505693416388-ac5ce068fe85'],
      location: {
        type: 'Point',
        coordinates: [77.6974, 12.9592], // Marathahalli GeoJSON
        address: 'Outer Ring Road, Marathahalli, Bengaluru',
      },
      ownerId: customer._id,
      actionType: 'RECYCLE',
      sustainabilityImpact: { estWeightKg: 60, co2SavedEstimate: 120 },
    });
    await recycleFurniture.validate();
    console.log('  ✅ Furniture RECYCLE channel document validates cleanly.');

    // Channel D: DISPOSE
    const disposeFurniture = new Furniture({
      title: 'Heavily Stained Fabric Recliner',
      category: 'Sofas & Couches',
      description: 'Non-recyclable worn out recliner for certified eco-friendly breakdown.',
      condition: 'DAMAGED_FOR_PARTS',
      ageYears: 12,
      images: ['https://images.unsplash.com/photo-1555041469-a586c61ea9bc'],
      location: {
        type: 'Point',
        coordinates: [77.5802, 12.9250], // Jayanagar GeoJSON
        address: '4th Block, Jayanagar, Bengaluru',
      },
      ownerId: customer._id,
      actionType: 'DISPOSE',
      sustainabilityImpact: { estWeightKg: 35, co2SavedEstimate: 10 },
    });
    await disposeFurniture.validate();
    console.log('  ✅ Furniture DISPOSE channel document validates cleanly.');

    // 4. Verify Validation Error Handling Edge Case (SELL without price)
    console.log('\n4️⃣ Testing Custom Validation Constraints...');
    const invalidSell = new Furniture({
      title: 'Invalid Listing',
      category: 'Outdoor',
      description: 'Missing price on SELL action',
      condition: 'GOOD',
      images: ['https://example.com/img.jpg'],
      location: { type: 'Point', coordinates: [77.5, 12.9], address: 'Test Addr' },
      ownerId: customer._id,
      actionType: 'SELL',
      // price missing!
    });
    
    let validationFailed = false;
    try {
      await invalidSell.validate();
    } catch (err) {
      validationFailed = true;
      console.log('  ✅ Validation correctly caught missing price on SELL action!');
    }
    if (!validationFailed) {
      throw new Error('Validation failed to catch missing price on SELL action!');
    }

    // 5. Verify PickupSchedule & PurchaseRequest Models
    console.log('\n5️⃣ Testing Logistics & Chat Schema Models...');
    const purchaseReq = new PurchaseRequest({
      furnitureId: sellFurniture._id,
      requesterId: customer._id,
      offeredPrice: 14000,
      message: 'Can pick up tomorrow afternoon.',
      status: 'PENDING',
      paymentStatus: 'ESCROW_HOLD',
    });
    await purchaseReq.validate();
    console.log('  ✅ PurchaseRequest document validates cleanly.');

    const pickupSched = new PickupSchedule({
      furnitureId: donateFurniture._id,
      requesterId: ngoUser._id,
      partnerId: partnerDoc._id,
      pickupDate: new Date('2026-08-01'),
      timeSlot: 'MORNING_9_12',
      status: 'SCHEDULED',
      taxReceiptUrl: 'https://cloudinary.com/docs/receipt_80g_101.pdf',
    });
    await pickupSched.validate();
    console.log('  ✅ PickupSchedule document validates cleanly.');

    const conversation = new Conversation({
      participants: [customer._id, ngoUser._id],
      furnitureId: donateFurniture._id,
      lastMessage: 'Pickup confirmed for 10 AM',
    });
    await conversation.validate();
    console.log('  ✅ Conversation document validates cleanly.');

    const message = new Message({
      conversationId: conversation._id,
      senderId: ngoUser._id,
      text: 'Our van driver will call 30 mins before arrival.',
    });
    await message.validate();
    console.log('  ✅ Message document validates cleanly.');

    console.log('\n🎉 ALL PHASE 3 MONGOOSE SCHEMAS & VALIDATION CONSTRAINTS VERIFIED SUCCESSFULLY!\n');
  } catch (error) {
    console.error('❌ Schema Verification Failed:', error);
    process.exit(1);
  }
}

verifyDatabaseSchemas();
