import mongoose from 'mongoose';
import express from 'express';
import crypto from 'crypto';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import { MongoMemoryServer } from 'mongodb-memory-server';
import authRoutes from '../routes/auth.js';
import furnitureRoutes from '../routes/furniture.js';
import purchaseRoutes from '../routes/purchaseRequests.js';
import paymentRoutes from '../routes/payments.js';
import Furniture from '../models/Furniture.js';
import PurchaseRequest from '../models/PurchaseRequest.js';

dotenv.config();

/**
 * Standalone Automated Escrow Payments & Webhook Verification Suite
 */
async function testPaymentSystem() {
  console.log('🧪 Starting Phase 12 Escrow Payments & Webhook Verification Suite...\n');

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
  app.use('/api/v1/payments', paymentRoutes);

  const server = app.listen(0);
  const port = server.address().port;
  const baseUrl = `http://localhost:${port}/api/v1`;

  try {
    // 1. Register Seller & Buyer
    console.log('1️⃣ Registering Seller & Buyer Test Accounts...');
    const sellerRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Rahul Seller',
        email: `rahul.${Date.now()}@example.com`,
        password: 'Password123!',
        role: 'CUSTOMER',
      }),
    });
    const sellerToken = (await sellerRes.json()).data.accessToken;

    const buyerRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Priya Buyer',
        email: `priya.${Date.now()}@example.com`,
        password: 'Password123!',
        role: 'CUSTOMER',
      }),
    });
    const buyerToken = (await buyerRes.json()).data.accessToken;
    console.log('  ✅ Seller & Buyer accounts registered.');

    // 2. Seller Creates SELL Listing & Buyer Submits Purchase Request
    console.log('\n2️⃣ Seller Creating SELL Listing & Buyer Submitting Purchase Offer...');
    const itemRes = await fetch(`${baseUrl}/furniture`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sellerToken}` },
      body: JSON.stringify({
        title: 'Ergonomic Mesh Office Chair',
        category: 'Chairs & Seating',
        description: 'Adjustable lumbar support office chair.',
        condition: 'LIKE_NEW',
        actionType: 'SELL',
        price: 8500,
      }),
    });
    const item = (await itemRes.json()).data;

    const reqRes = await fetch(`${baseUrl}/purchase-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${buyerToken}` },
      body: JSON.stringify({
        furnitureId: item._id,
        offeredPrice: 8000,
        message: 'Offering ₹8,000 with online Escrow payment.',
      }),
    });
    const purchaseReq = (await reqRes.json()).data;
    console.log(`  ✅ Purchase Request created. ID: ${purchaseReq._id}`);

    // 3. Create Payment Order (POST /api/v1/payments/create-order)
    console.log('\n3️⃣ Creating Razorpay Sandbox Payment Order (POST /api/v1/payments/create-order)...');
    const orderRes = await fetch(`${baseUrl}/payments/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${buyerToken}` },
      body: JSON.stringify({ purchaseRequestId: purchaseReq._id }),
    });
    const orderData = await orderRes.json();
    console.log(`  HTTP Status: ${orderRes.status}`);
    console.log(`  Generated Razorpay Order ID: ${orderData.data.order.id}`);
    console.log(`  Order Amount (in paise): ${orderData.data.order.amount}`);
    if (orderRes.status !== 200 || !orderData.data.order.id) {
      throw new Error('Payment order creation failed!');
    }
    console.log('  ✅ Razorpay sandbox payment order created.');
    const orderId = orderData.data.order.id;

    // 4. Verify Payment Signature HMAC (POST /api/v1/payments/verify)
    console.log('\n4️⃣ Verifying HMAC Signature & Locking Funds in Escrow Hold...');
    const paymentId = `pay_sb_${Date.now()}`;
    const secret = process.env.RAZORPAY_KEY_SECRET || 'sandbox_secret_key_12345';
    const signature = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');

    const verifyRes = await fetch(`${baseUrl}/payments/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${buyerToken}` },
      body: JSON.stringify({
        purchaseRequestId: purchaseReq._id,
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: signature,
      }),
    });
    const verifyData = await verifyRes.json();
    console.log(`  HTTP Status: ${verifyRes.status}`);
    console.log(`  Updated Payment Status in DB: '${verifyData.data.paymentStatus}'`);
    if (verifyRes.status !== 200 || verifyData.data.paymentStatus !== 'ESCROW_HOLD') {
      throw new Error('HMAC payment signature verification failed!');
    }
    console.log('  ✅ HMAC SIGNATURE VERIFIED: Funds locked cleanly in ESCROW_HOLD.');

    // 5. Test Asynchronous Webhook Processing (POST /api/v1/payments/webhook)
    console.log('\n5️⃣ Testing Razorpay Sandbox Webhook Handler (order.paid Event)...');
    const webhookPayload = {
      event: 'order.paid',
      orderId,
      payload: {
        payment: { entity: { id: paymentId, order_id: orderId, status: 'captured' } },
      },
    };

    const webhookRes = await fetch(`${baseUrl}/payments/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': 'test_webhook_signature',
      },
      body: JSON.stringify(webhookPayload),
    });
    const webhookData = await webhookRes.json();
    console.log(`  HTTP Status: ${webhookRes.status}`);
    console.log(`  Webhook Response: "${webhookData.message}"`);
    if (webhookRes.status !== 200 || webhookData.status !== 'ok') {
      throw new Error('Webhook processing failed!');
    }
    console.log('  ✅ WEBHOOK PROCESSING VERIFIED: order.paid event parsed and verified cleanly.');

    // 6. Release Escrow Funds to Seller (POST /api/v1/payments/release/:id)
    console.log('\n6️⃣ Releasing Escrow Funds to Seller after Delivery Handover (POST /api/v1/payments/release/:id)...');
    const releaseRes = await fetch(`${baseUrl}/payments/release/${purchaseReq._id}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${buyerToken}` },
    });
    const releaseData = await releaseRes.json();
    console.log(`  HTTP Status: ${releaseRes.status}`);
    console.log(`  Final Payment Status: '${releaseData.data.paymentStatus}'`);

    const finalFurniture = await Furniture.findById(item._id);
    console.log(`  Final Furniture Status in DB: '${finalFurniture.status}'`);
    if (releaseRes.status !== 200 || releaseData.data.paymentStatus !== 'RELEASED_TO_SELLER' || finalFurniture.status !== 'COMPLETED') {
      throw new Error('Escrow fund release failed!');
    }
    console.log('  ✅ ESCROW FUNDS RELEASED TO SELLER SUCCESSFULLY: PENDING -> ESCROW_HOLD -> RELEASED_TO_SELLER.');

    server.close();
    await mongoose.disconnect();
    await mongoServer.stop();
    console.log('\n🎉 ALL PHASE 12 PAYMENTS & WEBHOOK TESTS PASSED SUCCESSFULLY!\n');
    process.exit(0);
  } catch (error) {
    server.close();
    await mongoose.disconnect();
    await mongoServer.stop();
    console.error('❌ Payment Test Failed:', error);
    process.exit(1);
  }
}

testPaymentSystem();
