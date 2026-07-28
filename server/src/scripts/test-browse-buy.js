import mongoose from 'mongoose';
import express from 'express';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import { MongoMemoryServer } from 'mongodb-memory-server';
import authRoutes from '../routes/auth.js';
import furnitureRoutes from '../routes/furniture.js';
import purchaseRoutes from '../routes/purchaseRequests.js';
import Furniture from '../models/Furniture.js';
import PurchaseRequest from '../models/PurchaseRequest.js';

dotenv.config();

/**
 * Standalone Automated Browse & Buy Verification Test Suite
 */
async function testBrowseBuySystem() {
  console.log('🧪 Starting Phase 7 Browse & Buy Marketplace Verification Suite...\n');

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
  app.use('/api/v1/purchase-requests', purchaseRoutes);

  const server = app.listen(0);
  const port = server.address().port;
  const baseUrl = `http://localhost:${port}/api/v1`;

  try {
    // 1. Register Seller & Buyer Accounts
    console.log('1️⃣ Registering Seller & Buyer Test Accounts...');
    const sellerRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Karan Seller',
        email: `karan.seller.${Date.now()}@example.com`,
        password: 'Password123!',
        role: 'CUSTOMER',
      }),
    });
    const sellerData = await sellerRes.json();
    const sellerToken = sellerData.data.accessToken;

    const buyerRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Riya Buyer',
        email: `riya.buyer.${Date.now()}@example.com`,
        password: 'Password123!',
        role: 'CUSTOMER',
      }),
    });
    const buyerData = await buyerRes.json();
    const buyerToken = buyerData.data.accessToken;
    console.log('  ✅ Seller and Buyer accounts registered successfully.');

    // 2. Create 4 Listings across all 4 Disposition Channels
    console.log('\n2️⃣ Creating 4 Furniture Listings across (SELL, DONATE, RECYCLE, DISPOSE)...');
    
    // Listing 1: SELL
    const sellRes = await fetch(`${baseUrl}/furniture`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sellerToken}` },
      body: JSON.stringify({
        title: 'Luxury Leather Sofa Set',
        category: 'Sofas & Couches',
        description: 'Premium leather 3-seater couch.',
        condition: 'LIKE_NEW',
        actionType: 'SELL',
        price: 28000,
      }),
    });
    const sellItem = (await sellRes.json()).data;

    // Listing 2: DONATE
    await fetch(`${baseUrl}/furniture`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sellerToken}` },
      body: JSON.stringify({
        title: 'Wooden Bookcase for Shelter',
        category: 'Storage & Cabinets',
        description: 'Sturdy bookcase for NGO donation.',
        condition: 'GOOD',
        actionType: 'DONATE',
      }),
    });

    // Listing 3: RECYCLE
    await fetch(`${baseUrl}/furniture`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sellerToken}` },
      body: JSON.stringify({
        title: 'Scrap Iron Bed Frame',
        category: 'Beds & Mattresses',
        description: 'Metal recycling feedstock.',
        condition: 'DAMAGED_FOR_PARTS',
        actionType: 'RECYCLE',
      }),
    });

    // Listing 4: DISPOSE
    await fetch(`${baseUrl}/furniture`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sellerToken}` },
      body: JSON.stringify({
        title: 'Damaged Foam Sofa Cushion',
        category: 'Sofas & Couches',
        description: 'End-of-life disposal.',
        condition: 'DAMAGED_FOR_PARTS',
        actionType: 'DISPOSE',
      }),
    });
    console.log('  ✅ 4 Listings created across all 4 disposition channels.');

    // 3. Test Channel Isolation on Browse & Buy Feed
    console.log('\n3️⃣ Testing Channel Isolation on /api/v1/furniture/browse-buy Feed...');
    const browseRes = await fetch(`${baseUrl}/furniture/browse-buy`);
    const browseData = await browseRes.json();
    console.log(`  HTTP Status: ${browseRes.status}`);
    console.log(`  Total Items Returned in Browse Feed: ${browseData.data.length}`);
    
    const nonSellItems = browseData.data.filter((item) => item.actionType !== 'SELL');
    if (nonSellItems.length > 0) {
      throw new Error(`CRITICAL ISOLATION FAILURE: Found ${nonSellItems.length} non-SELL listings in Browse feed!`);
    }
    console.log('  ✅ STRICT CHANNEL ISOLATION VERIFIED: 0 DONATE/RECYCLE/DISPOSE listings appear in Browse feed.');
    console.log(`  Marketplace listing displayed: '${browseData.data[0].title}' (Price: ₹${browseData.data[0].price}).`);

    // 4. Buyer Submits Purchase Request with Escrow Hold
    console.log('\n4️⃣ Buyer Submitting Purchase Request (AVAILABLE -> REQUESTED)...');
    const reqRes = await fetch(`${baseUrl}/purchase-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${buyerToken}` },
      body: JSON.stringify({
        furnitureId: sellItem._id,
        offeredPrice: 26500,
        message: 'Hi Karan, offering ₹26,500 for immediate pickup.',
      }),
    });
    const reqData = await reqRes.json();
    console.log(`  HTTP Status: ${reqRes.status}`);
    console.log(`  Payment Status: ${reqData.data.paymentStatus}`);
    if (reqRes.status !== 201 || reqData.data.paymentStatus !== 'ESCROW_HOLD') {
      throw new Error(`Purchase request failed or missed Escrow Hold!`);
    }
    console.log('  ✅ Purchase request created cleanly in ESCROW_HOLD status.');
    const purchaseReqId = reqData.data._id;

    // 5. Seller Views Incoming Offers
    console.log('\n5️⃣ Seller Fetching Incoming Offers...');
    const sellerOffersRes = await fetch(`${baseUrl}/purchase-requests/seller`, {
      headers: { Authorization: `Bearer ${sellerToken}` },
    });
    const sellerOffersData = await sellerOffersRes.json();
    console.log(`  Seller has ${sellerOffersData.data.length} incoming offer(s).`);
    if (sellerOffersData.data.length !== 1) {
      throw new Error('Seller incoming offer query failed!');
    }
    console.log(`  Offer received from: ${sellerOffersData.data[0].requesterId.name} (Amount: ₹${sellerOffersData.data[0].offeredPrice}).`);

    // 6. Seller Accepts Offer (ACCEPTED -> Furniture Status: RESERVED)
    console.log('\n6️⃣ Seller Responding to Offer (Action: ACCEPT)...');
    const acceptRes = await fetch(`${baseUrl}/purchase-requests/${purchaseReqId}/respond`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sellerToken}` },
      body: JSON.stringify({ action: 'ACCEPT' }),
    });
    const acceptData = await acceptRes.json();
    console.log(`  HTTP Status: ${acceptRes.status}`);
    
    const updatedFurniture = await Furniture.findById(sellItem._id);
    console.log(`  Furniture Status Updated To: '${updatedFurniture.status}'`);
    if (acceptRes.status !== 200 || updatedFurniture.status !== 'RESERVED') {
      throw new Error('Seller ACCEPT action failed to update furniture status to RESERVED!');
    }
    console.log('  ✅ Offer accepted and Furniture status updated to RESERVED.');

    // 7. Complete Transaction (RESERVED -> COMPLETED)
    console.log('\n7️⃣ Completing Transaction (Handover Complete -> Furniture Status: COMPLETED)...');
    const completeRes = await fetch(`${baseUrl}/purchase-requests/${purchaseReqId}/complete`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${sellerToken}` },
    });
    const completeData = await completeRes.json();
    console.log(`  HTTP Status: ${completeRes.status}`);

    const finalFurniture = await Furniture.findById(sellItem._id);
    console.log(`  Final Furniture Status in DB: '${finalFurniture.status}'`);
    console.log(`  Final Escrow Payment Status: '${completeData.data.purchaseReq.paymentStatus}'`);
    if (completeRes.status !== 200 || finalFurniture.status !== 'COMPLETED') {
      throw new Error('Transaction completion failed to update furniture status to COMPLETED!');
    }
    console.log('  ✅ FULL TRANSACTION LIFECYCLE VERIFIED: AVAILABLE -> RESERVED -> COMPLETED.');

    server.close();
    await mongoose.disconnect();
    await mongoServer.stop();
    console.log('\n🎉 ALL PHASE 7 BROWSE & BUY MARKETPLACE TESTS PASSED SUCCESSFULLY!\n');
    process.exit(0);
  } catch (error) {
    server.close();
    await mongoose.disconnect();
    await mongoServer.stop();
    console.error('❌ Browse & Buy Test Failed:', error);
    process.exit(1);
  }
}

testBrowseBuySystem();
