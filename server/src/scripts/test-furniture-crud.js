import mongoose from 'mongoose';
import express from 'express';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import { MongoMemoryServer } from 'mongodb-memory-server';
import authRoutes from '../routes/auth.js';
import furnitureRoutes from '../routes/furniture.js';
import User from '../models/User.js';
import Furniture from '../models/Furniture.js';

dotenv.config();

/**
 * Standalone Automated Furniture CRUD Verification Test Suite
 */
async function testFurnitureCRUD() {
  console.log('🧪 Starting Phase 6 Furniture Management (CRUD) Verification Suite...\n');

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

  const server = app.listen(0);
  const port = server.address().port;
  const baseUrl = `http://localhost:${port}/api/v1`;

  try {
    // 1. Register User & Obtain JWT AccessToken
    console.log('1️⃣ Registering Test User & Obtaining Auth Token...');
    const userRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Meera Iyer',
        email: `meera.${Date.now()}@example.com`,
        password: 'Password123!',
        role: 'CUSTOMER',
      }),
    });
    const userData = await userRes.json();
    const token = userData.data.accessToken;
    console.log('  ✅ User registered & Bearer AccessToken acquired.');

    // 2. Create Listing: SELL Channel with Price
    console.log('\n2️⃣ Creating Listing under SELL Channel (Price: ₹12,500)...');
    const sellRes = await fetch(`${baseUrl}/furniture`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title: 'Ergonomic Mesh Office Chair',
        category: 'Chairs & Seating',
        description: 'High-back ergonomic chair with adjustable armrests.',
        condition: 'LIKE_NEW',
        ageYears: 1,
        actionType: 'SELL',
        price: 12500,
        address: 'Indiranagar, Bengaluru, KA',
      }),
    });
    const sellData = await sellRes.json();
    console.log(`  HTTP Status: ${sellRes.status}`);
    if (sellRes.status !== 201 || !sellData.data._id || sellData.data.price !== 12500) {
      throw new Error(`SELL listing creation failed: ${sellData.message}`);
    }
    console.log(`  ✅ SELL listing created successfully. ID: ${sellData.data._id}`);
    console.log(`  🍃 Sustainability Impact: ~${sellData.data.sustainabilityImpact.estWeightKg}kg weight diverted, ~${sellData.data.sustainabilityImpact.co2SavedEstimate}kg CO2 saved.`);
    const sellListingId = sellData.data._id;

    // 3. Create Listing: DONATE Channel without Price
    console.log('\n3️⃣ Creating Listing under DONATE Channel (Price Optional)...');
    const donateRes = await fetch(`${baseUrl}/furniture`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title: 'Wooden Study Table with Drawer',
        category: 'Tables & Desks',
        description: 'Sturdy wooden table suitable for student donation.',
        condition: 'GOOD',
        ageYears: 2,
        actionType: 'DONATE',
        address: 'Koramangala, Bengaluru, KA',
      }),
    });
    const donateData = await donateRes.json();
    console.log(`  HTTP Status: ${donateRes.status}`);
    if (donateRes.status !== 201 || !donateData.data._id) {
      throw new Error(`DONATE listing creation failed: ${donateData.message}`);
    }
    console.log(`  ✅ DONATE listing created successfully. ID: ${donateData.data._id}`);
    const donateListingId = donateData.data._id;

    // 4. Validation Failure Test: SELL Listing WITHOUT Price (Expect 400 Bad Request)
    console.log('\n4️⃣ Testing Conditional Price Validation Failure (SELL without Price, Expect 400)...');
    const invalidSellRes = await fetch(`${baseUrl}/furniture`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title: 'Invalid Teak Table',
        category: 'Tables & Desks',
        description: 'Missing price',
        condition: 'GOOD',
        actionType: 'SELL',
        // price omitted!
      }),
    });
    console.log(`  HTTP Status: ${invalidSellRes.status}`);
    if (invalidSellRes.status !== 400) {
      throw new Error(`Expected 400 Bad Request for missing SELL price, got ${invalidSellRes.status}`);
    }
    console.log('  ✅ Server correctly rejected SELL listing without price with 400 Bad Request.');

    // 5. Test getMyListings Endpoint
    console.log('\n5️⃣ Testing getMyListings Endpoint for Logged-in User...');
    const myListingsRes = await fetch(`${baseUrl}/furniture/my-listings`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const myListingsData = await myListingsRes.json();
    console.log(`  HTTP Status: ${myListingsRes.status}`);
    console.log(`  Found ${myListingsData.data.length} listings for user.`);
    if (myListingsRes.status !== 200 || myListingsData.data.length < 2) {
      throw new Error('getMyListings failed to retrieve user listings!');
    }
    console.log('  ✅ getMyListings retrieved owner listings cleanly.');

    // 6. Test Listing Update (Update Status to RESERVED)
    console.log('\n6️⃣ Testing Listing Update (Set status to RESERVED)...');
    const updateRes = await fetch(`${baseUrl}/furniture/${donateListingId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status: 'RESERVED' }),
    });
    const updateData = await updateRes.json();
    console.log(`  HTTP Status: ${updateRes.status}`);
    if (updateRes.status !== 200 || updateData.data.status !== 'RESERVED') {
      throw new Error('Listing update failed!');
    }
    console.log('  ✅ Listing status updated to RESERVED cleanly.');

    // 7. Test Listing Deletion
    console.log('\n7️⃣ Testing Listing Deletion...');
    const deleteRes = await fetch(`${baseUrl}/furniture/${sellListingId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    console.log(`  HTTP Status: ${deleteRes.status}`);
    if (deleteRes.status !== 200) {
      throw new Error('Listing deletion failed!');
    }

    const verifyDeleted = await Furniture.findById(sellListingId);
    if (verifyDeleted) {
      throw new Error('Document still exists in database after deletion!');
    }
    console.log('  ✅ Listing deleted and confirmed removed from MongoDB database.');

    server.close();
    await mongoose.disconnect();
    await mongoServer.stop();
    console.log('\n🎉 ALL PHASE 6 FURNITURE MANAGEMENT (CRUD) TESTS PASSED SUCCESSFULLY!\n');
    process.exit(0);
  } catch (error) {
    server.close();
    await mongoose.disconnect();
    await mongoServer.stop();
    console.error('❌ Furniture CRUD Test Failed:', error);
    process.exit(1);
  }
}

testFurnitureCRUD();
