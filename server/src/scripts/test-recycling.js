import mongoose from 'mongoose';
import express from 'express';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import { MongoMemoryServer } from 'mongodb-memory-server';
import authRoutes from '../routes/auth.js';
import furnitureRoutes from '../routes/furniture.js';
import recyclingRoutes from '../routes/recycling.js';
import adminRoutes from '../routes/admin.js';
import Furniture from '../models/Furniture.js';

dotenv.config();

/**
 * Standalone Automated Material Recycling Workflow & Material Filter Verification Suite
 */
async function testRecyclingWorkflow() {
  console.log('🧪 Starting Phase 9 Material Recycling Workflow & Material Filter Suite...\n');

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
  app.use('/api/v1/recycling', recyclingRoutes);
  app.use('/api/v1/admin', adminRoutes);

  const server = app.listen(0);
  const port = server.address().port;
  const baseUrl = `http://localhost:${port}/api/v1`;

  try {
    // 1. Register Customer & Admin
    console.log('1️⃣ Registering Customer & Admin Users...');
    const donorRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Siddharth Seller',
        email: `sid.${Date.now()}@example.com`,
        password: 'Password123!',
        role: 'CUSTOMER',
      }),
    });
    const donorToken = (await donorRes.json()).data.accessToken;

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
    console.log('  ✅ Donor and Admin accounts registered.');

    // 2. Customer Creates 3 RECYCLE Furniture Listings (Wood, Metal, Upholstery)
    console.log('\n2️⃣ Customer Creating 3 RECYCLE Listings (Wood, Metal, Upholstery)...');
    
    // Listing A: Metal
    const metalRes = await fetch(`${baseUrl}/furniture`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${donorToken}` },
      body: JSON.stringify({
        title: 'Broken Metal Bed Frame & Steel Pipes',
        category: 'Beds & Mattresses',
        description: 'Scrap iron and steel frame for metal extraction.',
        condition: 'DAMAGED_FOR_PARTS',
        actionType: 'RECYCLE',
      }),
    });
    const metalItem = (await metalRes.json()).data;

    // Listing B: Wood
    await fetch(`${baseUrl}/furniture`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${donorToken}` },
      body: JSON.stringify({
        title: 'Cracked Teak Wood Dining Table Slats',
        category: 'Tables & Desks',
        description: 'Solid teak wood timber for reprocessing.',
        condition: 'DAMAGED_FOR_PARTS',
        actionType: 'RECYCLE',
      }),
    });

    // Listing C: Upholstery / Foam
    await fetch(`${baseUrl}/furniture`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${donorToken}` },
      body: JSON.stringify({
        title: 'Torn Polyurethane Foam Recliner Cushion',
        category: 'Sofas & Couches',
        description: 'Dense foam and textile upholstery for recycling.',
        condition: 'DAMAGED_FOR_PARTS',
        actionType: 'RECYCLE',
      }),
    });
    console.log('  ✅ 3 RECYCLE listings created with material tags.');

    // 3. Register Recycler Partner (Starts in PENDING State)
    console.log('\n3️⃣ Registering Recycler Partner Account (Pending State Verification)...');
    const recyclerRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Rajesh Patel',
        email: `rajesh.${Date.now()}@ecocraftrecycling.com`,
        password: 'Password123!',
        role: 'RECYCLER',
        organizationName: 'EcoCraft Metal & Timber Recyclers',
        registrationNumber: 'REC-FACILITY-2026-88',
      }),
    });
    const recyclerData = await recyclerRes.json();
    const recyclerToken = recyclerData.data.accessToken;
    const partnerId = recyclerData.data.partner._id;
    console.log(`  Partner Status: '${recyclerData.data.partner.verificationStatus}'`);
    if (recyclerData.data.partner.verificationStatus !== 'PENDING') {
      throw new Error('Recycler Partner failed to start in PENDING state!');
    }
    console.log('  ✅ Recycler Partner registered in PENDING verification status.');

    // 4. SECURITY BYPASS TEST #1: PENDING Recycler attempts GET /api/v1/recycling -> Expect 403 Forbidden
    console.log('\n4️⃣ Testing Direct API Bypass #1: PENDING Recycler calls GET /api/v1/recycling (Expect 403 Forbidden)...');
    const directGetRes = await fetch(`${baseUrl}/recycling`, {
      headers: { Authorization: `Bearer ${recyclerToken}` },
    });
    const directGetData = await directGetRes.json();
    console.log(`  HTTP Status: ${directGetRes.status}`);
    console.log(`  Error Message: "${directGetData.message}"`);
    if (directGetRes.status !== 403) {
      throw new Error(`SECURITY VULNERABILITY: PENDING Recycler bypassed gate on GET /recycling! Got status ${directGetRes.status}`);
    }
    console.log('  ✅ BACKEND SECURITY GATE VERIFIED: PENDING Recycler blocked with 403 Forbidden.');

    // 5. SECURITY BYPASS TEST #2: PENDING Recycler attempts POST /api/v1/recycling/claim/:id -> Expect 403 Forbidden
    console.log('\n5️⃣ Testing Direct API Bypass #2: PENDING Recycler calls POST /api/v1/recycling/claim/:id (Expect 403 Forbidden)...');
    const directClaimRes = await fetch(`${baseUrl}/recycling/claim/${metalItem._id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${recyclerToken}` },
    });
    const directClaimData = await directClaimRes.json();
    console.log(`  HTTP Status: ${directClaimRes.status}`);
    console.log(`  Error Message: "${directClaimData.message}"`);
    if (directClaimRes.status !== 403) {
      throw new Error(`SECURITY VULNERABILITY: PENDING Recycler claimed batch without accreditation! Got status ${directClaimRes.status}`);
    }
    console.log('  ✅ BACKEND SECURITY GATE VERIFIED: Direct claim attempt blocked with 403 Forbidden.');

    // 6. Admin Accreditation Review Queue & Approval
    console.log('\n6️⃣ Admin Approving Recycler Accreditation...');
    const approveRes = await fetch(`${baseUrl}/admin/partners/${partnerId}/review`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ action: 'APPROVE', notes: 'Facility recycling license verified.' }),
    });
    const approveData = await approveRes.json();
    if (approveRes.status !== 200 || approveData.data.verificationStatus !== 'VERIFIED') {
      throw new Error('Admin accreditation approval failed!');
    }
    console.log('  ✅ Admin approved Recycler partner accreditation -> Status: VERIFIED.');

    // 7. MATERIAL FILTER TEST: VERIFIED Recycler calls GET /api/v1/recycling?materialType=metal
    console.log('\n7️⃣ Testing Material Filter: VERIFIED Recycler querying ?materialType=metal...');
    const filterRes = await fetch(`${baseUrl}/recycling?materialType=metal`, {
      headers: { Authorization: `Bearer ${recyclerToken}` },
    });
    const filterData = await filterRes.json();
    console.log(`  HTTP Status: ${filterRes.status}`);
    console.log(`  Total Batches Returned for materialType 'metal': ${filterData.data.length}`);
    if (filterRes.status !== 200 || filterData.data.length !== 1 || filterData.data[0].materialType !== 'metal') {
      throw new Error('Material filtering failed to return ONLY metal items!');
    }
    console.log(`  ✅ MATERIAL FILTER VERIFIED: Only metal batch returned ('${filterData.data[0].title}').`);

    // 8. VERIFIED Recycler Claims Metal Recycling Batch
    console.log('\n8️⃣ VERIFIED Recycler Claiming Metal Recycling Batch (POST /api/v1/recycling/claim/:id)...');
    const claimRes = await fetch(`${baseUrl}/recycling/claim/${metalItem._id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${recyclerToken}` },
      body: JSON.stringify({ timeSlot: 'AFTERNOON_12_3', notes: 'EcoCraft heavy truck pickup.' }),
    });
    const claimData = await claimRes.json();
    console.log(`  HTTP Status: ${claimRes.status}`);
    console.log(`  Transport Manifest URL: ${claimData.data.pickupSchedule.manifestUrl}`);

    const updatedFurniture = await Furniture.findById(metalItem._id);
    console.log(`  Updated Furniture Status in DB: '${updatedFurniture.status}'`);
    if (claimRes.status !== 200 || updatedFurniture.status !== 'RESERVED') {
      throw new Error('Recycling claim execution failed!');
    }
    console.log('  ✅ Recycling batch claimed successfully! Furniture status set to RESERVED and Manifest generated.');

    server.close();
    await mongoose.disconnect();
    await mongoServer.stop();
    console.log('\n🎉 ALL PHASE 9 MATERIAL RECYCLING WORKFLOW TESTS PASSED SUCCESSFULLY!\n');
    process.exit(0);
  } catch (error) {
    server.close();
    await mongoose.disconnect();
    await mongoServer.stop();
    console.error('❌ Recycling Workflow Test Failed:', error);
    process.exit(1);
  }
}

testRecyclingWorkflow();
