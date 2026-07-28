import mongoose from 'mongoose';
import express from 'express';
import http from 'http';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import { MongoMemoryServer } from 'mongodb-memory-server';
import authRoutes from '../routes/auth.js';
import furnitureRoutes from '../routes/furniture.js';
import donationRoutes from '../routes/donations.js';
import recyclingRoutes from '../routes/recycling.js';
import adminRoutes from '../routes/admin.js';
import swaggerRoutes from '../routes/swagger.js';

dotenv.config();

/**
 * Standalone Automated OpenAPI Documentation & 5-Endpoint Spot Check Verification Suite
 */
async function testApiDocsSystem() {
  console.log('🧪 Starting Phase 14 OpenAPI Documentation & 5-Endpoint Spot Check Suite...\n');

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
  app.use('/api/docs', swaggerRoutes);
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/furniture', furnitureRoutes);
  app.use('/api/v1/donations', donationRoutes);
  app.use('/api/v1/recycling', recyclingRoutes);
  app.use('/api/v1/admin', adminRoutes);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  const baseUrl = `http://localhost:${port}/api/v1`;
  const docsUrl = `http://localhost:${port}/api/docs`;

  try {
    // 1. Verify Swagger UI Endpoint (GET /api/docs)
    console.log('1️⃣ Querying GET /api/docs (Swagger UI Interactive Page)...');
    const docsRes = await fetch(docsUrl);
    const docsHtml = await docsRes.text();
    console.log(`  HTTP Status: ${docsRes.status}`);
    console.log(`  Content-Type: ${docsRes.headers.get('content-type')}`);
    if (docsRes.status !== 200 || !docsHtml.includes('SwaggerUIBundle')) {
      throw new Error('Swagger UI page rendering failed!');
    }
    console.log('  ✅ SWAGGER UI RENDERING VERIFIED (HTTP 200 OK).\n');

    // 2. Verify Raw OpenAPI Specification Endpoint (GET /api/docs/openapi.yaml)
    console.log('2️⃣ Querying GET /api/docs/openapi.yaml (OpenAPI 3.0 Spec)...');
    const specRes = await fetch(`${docsUrl}/openapi.yaml`);
    const specYaml = await specRes.text();
    console.log(`  HTTP Status: ${specRes.status}`);
    if (specRes.status !== 200 || !specYaml.includes('openapi: 3.0.3')) {
      throw new Error('OpenAPI YAML specification serving failed!');
    }
    console.log('  ✅ OPENAPI 3.0 SPECIFICATION FILE VERIFIED.\n');

    // 3. Spot Check #1: POST /api/v1/auth/register
    console.log('3️⃣ Spot Check #1: POST /api/v1/auth/register...');
    const regRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'OpenAPI Tester',
        email: `tester.${Date.now()}@platform.org`,
        password: 'Password123!',
        role: 'ADMIN',
      }),
    });
    const regData = await regRes.json();
    console.log(`  HTTP Status: ${regRes.status}`);
    console.log(`  AccessToken Issued: ${Boolean(regData.data?.accessToken)}`);
    if (regRes.status !== 201 || !regData.data?.accessToken) {
      throw new Error('Spot Check #1 failed!');
    }
    const adminToken = regData.data.accessToken;
    console.log('  ✅ Spot Check #1 PASSED.\n');

    // 4. Spot Check #2: GET /api/v1/furniture/browse-buy
    console.log('4️⃣ Spot Check #2: GET /api/v1/furniture/browse-buy...');
    const browseRes = await fetch(`${baseUrl}/furniture/browse-buy`);
    const browseData = await browseRes.json();
    console.log(`  HTTP Status: ${browseRes.status}`);
    console.log(`  Channel: '${browseData.channel}'`);
    if (browseRes.status !== 200 || browseData.channel !== 'SELL') {
      throw new Error('Spot Check #2 failed!');
    }
    console.log('  ✅ Spot Check #2 PASSED.\n');

    // 5. Spot Check #3: GET /api/v1/donations (Accreditation Security Gate)
    console.log('5️⃣ Spot Check #3: GET /api/v1/donations...');
    const donRes = await fetch(`${baseUrl}/donations`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const donData = await donRes.json();
    console.log(`  HTTP Status: ${donRes.status}`);
    console.log(`  Channel: '${donData.channel}'`);
    if (donRes.status !== 200 || donData.channel !== 'DONATE') {
      throw new Error('Spot Check #3 failed!');
    }
    console.log('  ✅ Spot Check #3 PASSED.\n');

    // 6. Spot Check #4: GET /api/v1/recycling (Material Feed)
    console.log('6️⃣ Spot Check #4: GET /api/v1/recycling...');
    const recRes = await fetch(`${baseUrl}/recycling`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const recData = await recRes.json();
    console.log(`  HTTP Status: ${recRes.status}`);
    console.log(`  Channel: '${recData.channel}'`);
    if (recRes.status !== 200 || recData.channel !== 'RECYCLE') {
      throw new Error('Spot Check #4 failed!');
    }
    console.log('  ✅ Spot Check #4 PASSED.\n');

    // 7. Spot Check #5: GET /api/v1/admin/analytics (Global Impact Metrics)
    console.log('7️⃣ Spot Check #5: GET /api/v1/admin/analytics...');
    const analyticsRes = await fetch(`${baseUrl}/admin/analytics`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const analyticsData = await analyticsRes.json();
    console.log(`  HTTP Status: ${analyticsRes.status}`);
    console.log(`  Analytics Total Listings: ${analyticsData.data?.totalListings}`);
    if (analyticsRes.status !== 200 || analyticsData.data?.totalListings === undefined) {
      throw new Error('Spot Check #5 failed!');
    }
    console.log('  ✅ Spot Check #5 PASSED.\n');

    server.close();
    await mongoose.disconnect();
    await mongoServer.stop();
    console.log('🎉 ALL PHASE 14 OPENAPI DOCUMENTATION & SPOT CHECK TESTS PASSED SUCCESSFULLY!\n');
    process.exit(0);
  } catch (error) {
    server.close();
    await mongoose.disconnect();
    await mongoServer.stop();
    console.error('❌ API Docs Test Failed:', error);
    process.exit(1);
  }
}

testApiDocsSystem();
