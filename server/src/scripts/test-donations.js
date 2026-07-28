import mongoose from 'mongoose';
import express from 'express';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import { MongoMemoryServer } from 'mongodb-memory-server';
import authRoutes from '../routes/auth.js';
import furnitureRoutes from '../routes/furniture.js';
import donationRoutes from '../routes/donations.js';
import adminRoutes from '../routes/admin.js';
import Furniture from '../models/Furniture.js';
import Partner from '../models/Partner.js';

dotenv.config();

/**
 * Standalone Automated Verified NGO Donation Workflow & Security Verification Suite
 */
async function testDonationWorkflow() {
  console.log('🧪 Starting Phase 8 Verified NGO Donation Workflow & Accreditation Security Suite...\n');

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
  app.use('/api/v1/donations', donationRoutes);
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
        name: 'Anita Donor',
        email: `anita.${Date.now()}@example.com`,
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

    // 2. Customer Creates DONATE Furniture Listing
    console.log('\n2️⃣ Customer Creating DONATE Furniture Listing...');
    const donateItemRes = await fetch(`${baseUrl}/furniture`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${donorToken}` },
      body: JSON.stringify({
        title: 'Oak Study Desks for Student Shelter',
        category: 'Tables & Desks',
        description: 'Set of 2 sturdy desks in mint condition.',
        condition: 'LIKE_NEW',
        actionType: 'DONATE',
        address: 'Koramangala, Bengaluru',
      }),
    });
    const donateItem = (await donateItemRes.json()).data;
    console.log(`  ✅ DONATE item created. ID: ${donateItem._id}`);

    // 3. Register NGO Partner (Starts in PENDING Verification Status)
    console.log('\n3️⃣ Registering NGO Partner Account (Pending State Verification)...');
    const ngoRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Brother Thomas',
        email: `thomas.${Date.now()}@hopeshelter.org`,
        password: 'Password123!',
        role: 'NGO',
        organizationName: 'Hope Shelter Foundation',
        registrationNumber: 'NGO-80G-2026-99',
        taxExemptionNo: '80G-EXEMPT-99',
      }),
    });
    const ngoData = await ngoRes.json();
    const ngoToken = ngoData.data.accessToken;
    const partnerId = ngoData.data.partner._id;
    console.log(`  Partner Status: '${ngoData.data.partner.verificationStatus}'`);
    if (ngoData.data.partner.verificationStatus !== 'PENDING') {
      throw new Error('NGO Partner failed to start in PENDING state!');
    }
    console.log('  ✅ NGO Partner registered in PENDING verification status.');

    // 4. SECURITY BYPASS TEST #1: PENDING NGO attempts GET /api/v1/donations -> Expect 403 Forbidden
    console.log('\n4️⃣ Testing Direct API Bypass #1: PENDING NGO calls GET /api/v1/donations (Expect 403 Forbidden)...');
    const directGetRes = await fetch(`${baseUrl}/donations`, {
      headers: { Authorization: `Bearer ${ngoToken}` },
    });
    const directGetData = await directGetRes.json();
    console.log(`  HTTP Status: ${directGetRes.status}`);
    console.log(`  Error Message: "${directGetData.message}"`);
    if (directGetRes.status !== 403) {
      throw new Error(`SECURITY VULNERABILITY: PENDING NGO bypassed gate on GET /donations! Got status ${directGetRes.status}`);
    }
    console.log('  ✅ BACKEND SECURITY GATE VERIFIED: PENDING NGO blocked with 403 Forbidden.');

    // 5. SECURITY BYPASS TEST #2: PENDING NGO attempts POST /api/v1/donations/claim/:id -> Expect 403 Forbidden
    console.log('\n5️⃣ Testing Direct API Bypass #2: PENDING NGO calls POST /api/v1/donations/claim/:id (Expect 403 Forbidden)...');
    const directClaimRes = await fetch(`${baseUrl}/donations/claim/${donateItem._id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ngoToken}` },
    });
    const directClaimData = await directClaimRes.json();
    console.log(`  HTTP Status: ${directClaimRes.status}`);
    console.log(`  Error Message: "${directClaimData.message}"`);
    if (directClaimRes.status !== 403) {
      throw new Error(`SECURITY VULNERABILITY: PENDING NGO claimed donation without accreditation! Got status ${directClaimRes.status}`);
    }
    console.log('  ✅ BACKEND SECURITY GATE VERIFIED: Direct claim attempt blocked with 403 Forbidden.');

    // 6. Admin Accreditation Review Queue & Approval
    console.log('\n6️⃣ Admin Reviewing Pending Partner Queue & Approving Accreditation...');
    const pendingQueueRes = await fetch(`${baseUrl}/admin/partners/pending`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const pendingQueueData = await pendingQueueRes.json();
    console.log(`  Admin Pending Queue Length: ${pendingQueueData.data.length}`);

    const approveRes = await fetch(`${baseUrl}/admin/partners/${partnerId}/review`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ action: 'APPROVE', notes: '80G Exemption Cert verified clean.' }),
    });
    const approveData = await approveRes.json();
    console.log(`  HTTP Status: ${approveRes.status}`);
    console.log(`  Updated Partner Status in DB: '${approveData.data.verificationStatus}'`);
    if (approveRes.status !== 200 || approveData.data.verificationStatus !== 'VERIFIED') {
      throw new Error('Admin accreditation approval failed!');
    }
    console.log('  ✅ Admin approved NGO partner accreditation -> Status: VERIFIED.');

    // 7. VERIFIED NGO calls GET /api/v1/donations (Expect 200 OK)
    console.log('\n7️⃣ VERIFIED NGO calling GET /api/v1/donations (Expect 200 OK)...');
    const verifiedGetRes = await fetch(`${baseUrl}/donations`, {
      headers: { Authorization: `Bearer ${ngoToken}` },
    });
    const verifiedGetData = await verifiedGetRes.json();
    console.log(`  HTTP Status: ${verifiedGetRes.status}`);
    console.log(`  Listings Returned: ${verifiedGetData.data.length}`);
    if (verifiedGetRes.status !== 200 || verifiedGetData.data.length !== 1) {
      throw new Error('VERIFIED NGO failed to fetch donation listings!');
    }
    console.log(`  ✅ VERIFIED NGO cleanly accessed DONATE feed: '${verifiedGetData.data[0].title}'.`);

    // 8. VERIFIED NGO Claims Donation Item (Expect 200 OK & 80G Receipt)
    console.log('\n8️⃣ VERIFIED NGO Claiming Donation Item (POST /api/v1/donations/claim/:id)...');
    const claimRes = await fetch(`${baseUrl}/donations/claim/${donateItem._id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ngoToken}` },
      body: JSON.stringify({ timeSlot: 'MORNING_9_12', notes: 'Hope Shelter van pickup.' }),
    });
    const claimData = await claimRes.json();
    console.log(`  HTTP Status: ${claimRes.status}`);
    console.log(`  Generated 80G Tax Receipt URL: ${claimData.data.pickupSchedule.taxReceiptUrl}`);

    const updatedFurniture = await Furniture.findById(donateItem._id);
    console.log(`  Updated Furniture Status in DB: '${updatedFurniture.status}'`);
    if (claimRes.status !== 200 || updatedFurniture.status !== 'RESERVED') {
      throw new Error('Donation claim execution failed!');
    }
    console.log('  ✅ Donation claimed successfully! Furniture status set to RESERVED and 80G Tax Receipt issued.');

    server.close();
    await mongoose.disconnect();
    await mongoServer.stop();
    console.log('\n🎉 ALL PHASE 8 VERIFIED NGO DONATION WORKFLOW TESTS PASSED SUCCESSFULLY!\n');
    process.exit(0);
  } catch (error) {
    server.close();
    await mongoose.disconnect();
    await mongoServer.stop();
    console.error('❌ Donation Workflow Test Failed:', error);
    process.exit(1);
  }
}

testDonationWorkflow();
