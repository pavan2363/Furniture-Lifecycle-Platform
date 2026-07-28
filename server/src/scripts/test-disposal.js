import mongoose from 'mongoose';
import express from 'express';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import { MongoMemoryServer } from 'mongodb-memory-server';
import authRoutes from '../routes/auth.js';
import furnitureRoutes from '../routes/furniture.js';
import disposalRoutes from '../routes/disposal.js';
import adminRoutes from '../routes/admin.js';
import Furniture from '../models/Furniture.js';
import PickupSchedule from '../models/PickupSchedule.js';

dotenv.config();

/**
 * Standalone Automated Responsible Disposal Workflow & Hazard Handling Verification Suite
 */
async function testDisposalWorkflow() {
  console.log('🧪 Starting Phase 10 Responsible Disposal Workflow & Hazard Flag Suite...\n');

  // Start MongoMemoryServer
  console.log('📦 Starting MongoMemoryServer for test isolation...');
  const mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);
  console.log('  ✅ Connected to MongoMemoryServer.\n');

  // Setup express test app
  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/furniture', furnitureRoutes);
  app.use('/api/v1/disposal', disposalRoutes);
  app.use('/api/v1/admin', adminRoutes);

  const server = app.listen(0);
  const port = server.address().port;
  const baseUrl = `http://localhost:${port}/api/v1`;

  try {
    // 1. Register Customer & Admin
    console.log('1️⃣ Registering Customer & Admin Users...');
    const customerRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Vikram Customer',
        email: `vikram.${Date.now()}@example.com`,
        password: 'Password123!',
        role: 'CUSTOMER',
      }),
    });
    const customerToken = (await customerRes.json()).data.accessToken;

    const adminRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'System Admin',
        email: `admin.${Date.now()}@platform.gov`,
        password: 'Password123!',
        role: 'ADMIN',
      }),
    });
    const adminToken = (await adminRes.json()).data.accessToken;
    console.log('  ✅ Customer and Admin accounts registered.');

    // 2. Customer Creates 2 DISPOSE Furniture Listings (Standard & Heavy Bulk Hazard)
    console.log('\n2️⃣ Customer Creating 2 DISPOSE Listings (Standard & Heavy Bulk Hazard)...');
    
    // Listing A: Heavy Bulk Sofa
    const bulkRes = await fetch(`${baseUrl}/furniture`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        title: 'Heavily Moulded 3-Seater Leather Couch',
        category: 'Sofas & Couches',
        description: 'Water damaged heavy couch requiring bulk eco-disposal.',
        condition: 'DAMAGED_FOR_PARTS',
        ageYears: 12,
        actionType: 'DISPOSE',
      }),
    });
    const bulkItem = (await bulkRes.json()).data;

    // Listing B: Standard Chair
    await fetch(`${baseUrl}/furniture`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        title: 'Broken Plastic Stool',
        category: 'Outdoor',
        description: 'Cracked plastic stool for eco breakdown.',
        condition: 'DAMAGED_FOR_PARTS',
        actionType: 'DISPOSE',
      }),
    });
    console.log('  ✅ 2 DISPOSE listings created.');

    // 3. Register Disposal Partner Account (Starts in PENDING Verification Status)
    console.log('\n3️⃣ Registering Disposal Partner Account (Pending State Verification)...');
    const disposalRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'CleanEarth EcoDisposal',
        email: `cleanearth.${Date.now()}@disposal.com`,
        password: 'Password123!',
        role: 'DISPOSAL_PARTNER',
        organizationName: 'CleanEarth Zero-Landfill Fleet',
        registrationNumber: 'DISPOSAL-PERMIT-2026-101',
      }),
    });
    const disposalData = await disposalRes.json();
    const disposalToken = disposalData.data.accessToken;
    const partnerId = disposalData.data.partner._id;
    console.log(`  Partner Status: '${disposalData.data.partner.verificationStatus}'`);
    if (disposalData.data.partner.verificationStatus !== 'PENDING') {
      throw new Error('Disposal Partner failed to start in PENDING state!');
    }
    console.log('  ✅ Disposal Partner registered in PENDING verification status.');

    // 4. SECURITY BYPASS TEST #1: PENDING Disposal Partner attempts GET /api/v1/disposal -> Expect 403 Forbidden
    console.log('\n4️⃣ Testing Direct API Bypass #1: PENDING Disposal Partner calls GET /api/v1/disposal (Expect 403)...');
    const directGetRes = await fetch(`${baseUrl}/disposal`, {
      headers: { Authorization: `Bearer ${disposalToken}` },
    });
    const directGetData = await directGetRes.json();
    console.log(`  HTTP Status: ${directGetRes.status}`);
    console.log(`  Error Message: "${directGetData.message}"`);
    if (directGetRes.status !== 403) {
      throw new Error(`SECURITY VULNERABILITY: PENDING Disposal Partner bypassed gate! Got status ${directGetRes.status}`);
    }
    console.log('  ✅ BACKEND SECURITY GATE VERIFIED: PENDING Disposal Partner blocked with 403 Forbidden.');

    // 5. SECURITY BYPASS TEST #2: PENDING Disposal Partner attempts POST /api/v1/disposal/book/:id -> Expect 403
    console.log('\n5️⃣ Testing Direct API Bypass #2: PENDING Disposal Partner calls POST /api/v1/disposal/book/:id (Expect 403)...');
    const directBookRes = await fetch(`${baseUrl}/disposal/book/${bulkItem._id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${disposalToken}` },
    });
    const directBookData = await directBookRes.json();
    console.log(`  HTTP Status: ${directBookRes.status}`);
    console.log(`  Error Message: "${directBookData.message}"`);
    if (directBookRes.status !== 403) {
      throw new Error(`SECURITY VULNERABILITY: PENDING Disposal Partner booked task without accreditation! Got status ${directBookRes.status}`);
    }
    console.log('  ✅ BACKEND SECURITY GATE VERIFIED: Direct booking attempt blocked with 403 Forbidden.');

    // 6. Admin Accreditation Review Queue & Approval
    console.log('\n6️⃣ Admin Approving Disposal Partner Accreditation...');
    const approveRes = await fetch(`${baseUrl}/admin/partners/${partnerId}/review`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ action: 'APPROVE', notes: 'Zero-landfill disposal permit verified.' }),
    });
    const approveData = await approveRes.json();
    if (approveRes.status !== 200 || approveData.data.verificationStatus !== 'VERIFIED') {
      throw new Error('Admin accreditation approval failed!');
    }
    console.log('  ✅ Admin approved Disposal Partner accreditation -> Status: VERIFIED.');

    // 7. HAZARD FLAG TEST: VERIFIED Disposal Partner calls GET /api/v1/disposal
    console.log('\n7️⃣ Testing Hazard Flag Parsing: VERIFIED Disposal Partner calling GET /api/v1/disposal...');
    const feedRes = await fetch(`${baseUrl}/disposal`, {
      headers: { Authorization: `Bearer ${disposalToken}` },
    });
    const feedData = await feedRes.json();
    console.log(`  HTTP Status: ${feedRes.status}`);
    console.log(`  Total Tasks Returned: ${feedData.data.length}`);
    
    const bulkTask = feedData.data.find((item) => item._id === bulkItem._id);
    console.log(`  Bulk Task Special Handling Flag: ${bulkTask?.requiresSpecialHandling}`);
    console.log(`  Bulk Task Hazard Category: '${bulkTask?.hazardCategory}'`);
    if (feedRes.status !== 200 || !bulkTask?.requiresSpecialHandling || !['heavy_bulk', 'mould_moisture'].includes(bulkTask?.hazardCategory)) {
      throw new Error('Hazard handling flag parsing failed!');
    }
    console.log(`  ✅ HAZARD FLAG PARSING VERIFIED: Item tagged cleanly with requiresSpecialHandling: true & hazardCategory: ${bulkTask?.hazardCategory}.`);

    // 8. VERIFIED Disposal Partner Books Disposal Task
    console.log('\n8️⃣ VERIFIED Disposal Partner Booking Pickup Task (POST /api/v1/disposal/book/:id)...');
    const bookRes = await fetch(`${baseUrl}/disposal/book/${bulkItem._id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${disposalToken}` },
      body: JSON.stringify({ timeSlot: 'MORNING_9_12', notes: 'CleanEarth heavy winch truck dispatched.' }),
    });
    const bookData = await bookRes.json();
    console.log(`  HTTP Status: ${bookRes.status}`);
    console.log(`  Zero-Landfill Manifest URL: ${bookData.data.pickupSchedule.manifestUrl}`);

    const updatedFurniture = await Furniture.findById(bulkItem._id);
    console.log(`  Updated Furniture Status in DB: '${updatedFurniture.status}'`);
    if (bookRes.status !== 200 || updatedFurniture.status !== 'RESERVED') {
      throw new Error('Disposal booking execution failed!');
    }
    console.log('  ✅ Eco-Disposal task booked successfully! Furniture status set to RESERVED and Manifest URL generated.');

    // 9. Upload Completed Zero-Landfill Breakdown Certificate
    console.log('\n9️⃣ Uploading Final Zero-Landfill Manifest Certificate (PATCH /api/v1/disposal/manifest/:id)...');
    const scheduleId = bookData.data.pickupSchedule._id;
    const manifestRes = await fetch(`${baseUrl}/disposal/manifest/${scheduleId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${disposalToken}` },
      body: JSON.stringify({
        manifestUrl: 'https://cloudinary.com/docs/certified_zero_landfill_manifest_complete.pdf',
      }),
    });
    const manifestData = await manifestRes.json();
    console.log(`  HTTP Status: ${manifestRes.status}`);

    const finalFurniture = await Furniture.findById(bulkItem._id);
    console.log(`  Final Furniture Status in DB: '${finalFurniture.status}'`);
    if (manifestRes.status !== 200 || finalFurniture.status !== 'COMPLETED') {
      throw new Error('Manifest upload failed to update furniture status to COMPLETED!');
    }
    console.log('  ✅ Zero-landfill manifest uploaded & Furniture status updated to COMPLETED.');

    server.close();
    await mongoose.disconnect();
    await mongoServer.stop();
    console.log('\n🎉 ALL PHASE 10 RESPONSIBLE DISPOSAL WORKFLOW TESTS PASSED SUCCESSFULLY!\n');
    process.exit(0);
  } catch (error) {
    server.close();
    await mongoose.disconnect();
    await mongoServer.stop();
    console.error('❌ Disposal Workflow Test Failed:', error);
    process.exit(1);
  }
}

testDisposalWorkflow();
