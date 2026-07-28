import mongoose from 'mongoose';
import express from 'express';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import { MongoMemoryServer } from 'mongodb-memory-server';
import authRoutes from '../routes/auth.js';
import { protect, authorize, requireVerifiedPartner } from '../middleware/auth.js';

dotenv.config();

/**
 * Standalone Automated Authentication & Verification Test Suite
 */
async function testAuthSystem() {
  console.log('🧪 Starting Phase 5 Authentication & Authorization Verification Suite...\n');

  // Start in-memory MongoDB server
  console.log('📦 Starting MongoMemoryServer for test isolation...');
  const mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);
  console.log('  ✅ Connected to MongoMemoryServer.\n');

  // Setup express test app in memory
  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use('/api/v1/auth', authRoutes);

  // Add dummy protected test endpoints
  app.get('/api/v1/test/protected', protect, (req, res) => {
    res.status(200).json({ success: true, message: 'Protected endpoint access granted!', user: req.user });
  });

  app.get('/api/v1/test/admin-only', protect, authorize('ADMIN'), (req, res) => {
    res.status(200).json({ success: true, message: 'Admin-only endpoint access granted!' });
  });

  app.get('/api/v1/test/verified-ngo-only', protect, authorize('NGO'), requireVerifiedPartner, (req, res) => {
    res.status(200).json({ success: true, message: 'Verified NGO endpoint access granted!' });
  });

  // Start test HTTP server on random port
  const server = app.listen(0);
  const port = server.address().port;
  const baseUrl = `http://localhost:${port}/api/v1`;

  try {
    // 1. Test Customer Registration
    console.log('1️⃣ Testing Customer Registration...');
    const customerRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Aarav Patel',
        email: `aarav.${Date.now()}@example.com`,
        password: 'Password123!',
        role: 'CUSTOMER',
        phone: '+91 99999 88888',
      }),
    });
    const customerData = await customerRes.json();
    console.log(`  HTTP Status: ${customerRes.status}`);
    if (customerRes.status !== 201 || !customerData.data.accessToken) {
      throw new Error(`Customer registration failed: ${customerData.message}`);
    }
    console.log('  ✅ Customer registration succeeded. AccessToken issued.');
    const customerToken = customerData.data.accessToken;

    // 2. Test NGO Partner Registration (Pending Verification State)
    console.log('\n2️⃣ Testing NGO Partner Registration (Pending State Verification)...');
    const ngoRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Seva Shelter Org',
        email: `seva.${Date.now()}@org.in`,
        password: 'Password123!',
        role: 'NGO',
        organizationName: 'Seva Shelter Foundation',
        registrationNumber: 'NGO-80G-2026-99',
        taxExemptionNo: '80G-EXEMPT-999',
      }),
    });
    const ngoData = await ngoRes.json();
    console.log(`  HTTP Status: ${ngoRes.status}`);
    console.log(`  Partner Verification Status: ${ngoData.data.partner?.verificationStatus}`);
    if (ngoRes.status !== 201 || ngoData.data.partner?.verificationStatus !== 'PENDING') {
      throw new Error(`NGO registration failed to set PENDING state!`);
    }
    console.log('  ✅ NGO Partner registered in PENDING verification state as required.');
    const ngoToken = ngoData.data.accessToken;

    // 3. Test Protected Route WITHOUT Token (Expect 401 Unauthorized)
    console.log('\n3️⃣ Testing Protected Route WITHOUT Token (Expect 401 Unauthorized)...');
    const unauthRes = await fetch(`${baseUrl}/test/protected`);
    console.log(`  HTTP Status: ${unauthRes.status}`);
    if (unauthRes.status !== 401) {
      throw new Error(`Expected 401 Unauthorized, got ${unauthRes.status}`);
    }
    console.log('  ✅ Unauthenticated request correctly blocked with 401 Unauthorized.');

    // 4. Test Protected Route WITH Valid Token (Expect 200 OK)
    console.log('\n4️⃣ Testing Protected Route WITH Valid Bearer Token (Expect 200 OK)...');
    const authRes = await fetch(`${baseUrl}/test/protected`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    const authData = await authRes.json();
    console.log(`  HTTP Status: ${authRes.status}`);
    if (authRes.status !== 200 || !authData.success) {
      throw new Error(`Protected route access failed with valid token!`);
    }
    console.log(`  ✅ Protected route accessed cleanly as user: '${authData.user.name}'.`);

    // 5. Test Role-Based Restriction (Customer attempting Admin Route -> Expect 403 Forbidden)
    console.log('\n5️⃣ Testing RBAC Role Restriction (Customer -> Admin Route, Expect 403 Forbidden)...');
    const rbacRes = await fetch(`${baseUrl}/test/admin-only`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    console.log(`  HTTP Status: ${rbacRes.status}`);
    if (rbacRes.status !== 403) {
      throw new Error(`Expected 403 Forbidden for RBAC violation, got ${rbacRes.status}`);
    }
    console.log('  ✅ Customer blocked from Admin-only route with 403 Forbidden.');

    // 6. Test Partner Pending Gate (Pending NGO attempting Verified Route -> Expect 403 Forbidden)
    console.log('\n6️⃣ Testing Pending Partner Gate (Pending NGO -> Verified Route, Expect 403 Forbidden)...');
    const partnerGateRes = await fetch(`${baseUrl}/test/verified-ngo-only`, {
      headers: { Authorization: `Bearer ${ngoToken}` },
    });
    const partnerGateData = await partnerGateRes.json();
    console.log(`  HTTP Status: ${partnerGateRes.status}`);
    console.log(`  Response Message: "${partnerGateData.message}"`);
    if (partnerGateRes.status !== 403) {
      throw new Error(`Expected 403 Forbidden for PENDING partner, got ${partnerGateRes.status}`);
    }
    console.log('  ✅ Pending NGO partner correctly blocked from verified routes until approved.');

    // 7. Test User Login Endpoint
    console.log('\n7️⃣ Testing User Login Endpoint...');
    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: customerData.data.user.email,
        password: 'Password123!',
      }),
    });
    const loginData = await loginRes.json();
    console.log(`  HTTP Status: ${loginRes.status}`);
    if (loginRes.status !== 200 || !loginData.data.accessToken) {
      throw new Error('Login failed with valid credentials!');
    }
    console.log('  ✅ Login authentication & JWT issuance verified.');

    server.close();
    await mongoose.disconnect();
    await mongoServer.stop();
    console.log('\n🎉 ALL PHASE 5 AUTHENTICATION & AUTHORIZATION TESTS PASSED SUCCESSFULLY!\n');
    process.exit(0);
  } catch (error) {
    server.close();
    await mongoose.disconnect();
    await mongoServer.stop();
    console.error('❌ Auth Verification Test Failed:', error);
    process.exit(1);
  }
}

testAuthSystem();
