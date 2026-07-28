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
import User from '../models/User.js';

dotenv.config();

/**
 * Standalone Automated Admin Panel Governance & Accreditation Verification Suite
 */
async function testAdminPortalSystem() {
  console.log('🧪 Starting Phase 13 Admin Panel Governance & Analytics Suite...\n');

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
    // 1. Register Donor, Admin, and NGO Partner (PENDING)
    console.log('1️⃣ Registering Donor, Admin, and PENDING NGO Partner Accounts...');
    const donorRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Deepa Donor',
        email: `deepa.${Date.now()}@example.com`,
        password: 'Password123!',
        role: 'CUSTOMER',
      }),
    });
    const donorToken = (await donorRes.json()).data.accessToken;

    const adminRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Super Admin',
        email: `admin.${Date.now()}@platform.gov`,
        password: 'Password123!',
        role: 'ADMIN',
      }),
    });
    const adminToken = (await adminRes.json()).data.accessToken;

    const ngoRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Sister Mary',
        email: `mary.${Date.now()}@ashashelter.org`,
        password: 'Password123!',
        role: 'NGO',
        organizationName: 'Asha Shelter NGO',
        registrationNumber: 'NGO-80G-2026-777',
      }),
    });
    const ngoData = await ngoRes.json();
    const ngoToken = ngoData.data.accessToken;
    const partnerId = ngoData.data.partner._id;
    const ngoUserId = ngoData.data.user.id || ngoData.data.user._id;
    console.log(`  NGO Partner Verification Status: '${ngoData.data.partner.verificationStatus}'`);

    // 2. Donor Creates DONATE Furniture Listing
    console.log('\n2️⃣ Donor Creating DONATE Listing...');
    const itemRes = await fetch(`${baseUrl}/furniture`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${donorToken}` },
      body: JSON.stringify({
        title: 'Bunk Bed Frame for Children Shelter',
        category: 'Beds & Mattresses',
        description: 'Solid pine wood bunk bed frame.',
        condition: 'GOOD',
        actionType: 'DONATE',
      }),
    });
    const donateItem = (await itemRes.json()).data;
    console.log(`  ✅ DONATE listing created. ID: ${donateItem._id}`);

    // 3. PRE-APPROVAL GATE CHECK: PENDING NGO calls GET /api/v1/donations -> Expect 403 Forbidden
    console.log('\n3️⃣ PRE-APPROVAL GATE CHECK: PENDING NGO calling GET /api/v1/donations (Expect 403 Forbidden)...');
    const preRes = await fetch(`${baseUrl}/donations`, {
      headers: { Authorization: `Bearer ${ngoToken}` },
    });
    const preData = await preRes.json();
    console.log(`  HTTP Status: ${preRes.status}`);
    console.log(`  Message: "${preData.message}"`);
    if (preRes.status !== 403) {
      throw new Error('SECURITY VULNERABILITY: Unverified NGO accessed DONATE feed before Admin approval!');
    }
    console.log('  ✅ PRE-APPROVAL GATE VERIFIED: PENDING NGO blocked with 403 Forbidden.');

    // 4. Admin Reviews Queue & Approves NGO Partner Accreditation
    console.log('\n4️⃣ Admin Reviewing Pending Queue & Approving NGO Partner Accreditation...');
    const queueRes = await fetch(`${baseUrl}/admin/partners/pending`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const queueData = await queueRes.json();
    console.log(`  Pending Queue Length: ${queueData.data.length}`);

    const approveRes = await fetch(`${baseUrl}/admin/partners/${partnerId}/review`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ action: 'APPROVE', notes: '80G Tax Exemption Certificate Verified.' }),
    });
    const approveData = await approveRes.json();
    console.log(`  HTTP Status: ${approveRes.status}`);
    console.log(`  Updated Verification Status: '${approveData.data.verificationStatus}'`);
    if (approveRes.status !== 200 || approveData.data.verificationStatus !== 'VERIFIED') {
      throw new Error('Admin accreditation approval failed!');
    }
    console.log('  ✅ Admin approved NGO partner accreditation -> Status: VERIFIED.');

    // 5. POST-APPROVAL GATE CHECK: Now VERIFIED NGO calls GET /api/v1/donations -> Expect 200 OK & Item
    console.log('\n5️⃣ POST-APPROVAL GATE CHECK: VERIFIED NGO calling GET /api/v1/donations (Expect 200 OK)...');
    const postRes = await fetch(`${baseUrl}/donations`, {
      headers: { Authorization: `Bearer ${ngoToken}` },
    });
    const postData = await postRes.json();
    console.log(`  HTTP Status: ${postRes.status}`);
    console.log(`  Total Items Returned in DONATE Feed: ${postData.data.length}`);
    if (postRes.status !== 200 || postData.data.length !== 1) {
      throw new Error('VERIFIED NGO failed to gain immediate access to DONATE listings after approval!');
    }
    console.log(`  ✅ ACCREDITATION UNLOCK VERIFIED: Verified NGO immediately saw item '${postData.data[0].title}'.`);

    // 6. Verified NGO Claims Item & Completes Task
    console.log('\n6️⃣ Verified NGO Claiming Donation Item...');
    const claimRes = await fetch(`${baseUrl}/donations/claim/${donateItem._id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ngoToken}` },
    });
    console.log(`  Claim HTTP Status: ${claimRes.status}`);

    // Mark completed for analytics testing
    await Furniture.findByIdAndUpdate(donateItem._id, { status: 'COMPLETED' });

    // 7. Admin Queries Global Sustainability Analytics Engine
    console.log('\n7️⃣ Admin Querying Global Environmental Sustainability Analytics (GET /api/v1/admin/analytics)...');
    const analyticsRes = await fetch(`${baseUrl}/admin/analytics`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const analyticsData = await analyticsRes.json();
    console.log(`  HTTP Status: ${analyticsRes.status}`);
    console.log(`  Total Landfill Weight Diverted: ${analyticsData.data.totalLandfillDivertedKg} kg (${analyticsData.data.totalLandfillDivertedTonnes} Tonnes)`);
    console.log(`  Total CO2 Saved: ${analyticsData.data.totalCo2SavedKg} kg CO2`);
    console.log(`  Completion Rate: ${analyticsData.data.completionRatePercent}%`);
    if (analyticsRes.status !== 200 || analyticsData.data.totalLandfillDivertedKg <= 0) {
      throw new Error('Global analytics engine computation failed!');
    }
    console.log('  ✅ GLOBAL SUSTAINABILITY ANALYTICS VERIFIED.');

    // 8. Test User Governance (Account Suspension)
    console.log('\n8️⃣ Admin Testing User Governance (Suspending NGO User Account)...');
    const suspendRes = await fetch(`${baseUrl}/admin/users/${ngoUserId}/suspend`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const suspendData = await suspendRes.json();
    console.log(`  HTTP Status: ${suspendRes.status}`);
    console.log(`  User Account isSuspended: ${suspendData.data.isSuspended}`);

    // Suspended User attempts access -> Expect 403 Forbidden
    const blockedRes = await fetch(`${baseUrl}/donations`, {
      headers: { Authorization: `Bearer ${ngoToken}` },
    });
    const blockedData = await blockedRes.json();
    console.log(`  Suspended User Attempt HTTP Status: ${blockedRes.status}`);
    console.log(`  Message: "${blockedData.message}"`);
    if (blockedRes.status !== 403) {
      throw new Error('Account suspension enforcement failed!');
    }
    console.log('  ✅ USER GOVERNANCE & SUSPENSION ENFORCEMENT VERIFIED.');

    server.close();
    await mongoose.disconnect();
    await mongoServer.stop();
    console.log('\n🎉 ALL PHASE 13 ADMIN PANEL & ANALYTICS TESTS PASSED SUCCESSFULLY!\n');
    process.exit(0);
  } catch (error) {
    server.close();
    await mongoose.disconnect();
    await mongoServer.stop();
    console.error('❌ Admin Portal Test Failed:', error);
    process.exit(1);
  }
}

testAdminPortalSystem();
