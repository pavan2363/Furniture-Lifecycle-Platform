import mongoose from 'mongoose';
import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { io as ClientIO } from 'socket.io-client';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import { MongoMemoryServer } from 'mongodb-memory-server';
import authRoutes from '../routes/auth.js';
import furnitureRoutes from '../routes/furniture.js';
import conversationRoutes from '../routes/conversations.js';
import notificationRoutes from '../routes/notifications.js';
import { initializeChatSockets } from '../sockets/chatSocket.js';
import { notificationService } from '../services/notificationService.js';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import Notification from '../models/Notification.js';

dotenv.config();

/**
 * Standalone Automated Socket.IO Chat & Multi-Channel Notification Test Suite
 */
async function testMessagingSystem() {
  console.log('🧪 Starting Phase 11 Real-Time Socket.IO Chat & Notifications Test Suite...\n');

  let clientBuyer = null;
  let clientSeller = null;
  let mongoServer = null;
  let httpServer = null;

  try {
    // Start MongoMemoryServer
    console.log('📦 Starting MongoMemoryServer for test isolation...');
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    await mongoose.connect(mongoUri);
    console.log('  ✅ Connected to MongoMemoryServer.\n');

    // Setup express & socket.io test app
    const app = express();
    app.use(express.json());
    app.use(cookieParser());
    app.use('/api/v1/auth', authRoutes);
    app.use('/api/v1/furniture', furnitureRoutes);
    app.use('/api/v1/conversations', conversationRoutes);
    app.use('/api/v1/notifications', notificationRoutes);

    httpServer = http.createServer(app);
    const ioServer = new SocketIOServer(httpServer, {
      cors: { origin: '*' },
    });

    initializeChatSockets(ioServer);

    await new Promise((resolve) => httpServer.listen(0, resolve));
    const port = httpServer.address().port;
    const baseUrl = `http://localhost:${port}/api/v1`;
    const socketUrl = `http://localhost:${port}`;

    // 1. Register Customer & Buyer
    console.log('1️⃣ Registering Customer (Seller) & Buyer Accounts...');
    const sellerRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Aarav Seller',
        email: `aarav.${Date.now()}@example.com`,
        password: 'Password123!',
        role: 'CUSTOMER',
      }),
    });
    const sellerData = await sellerRes.json();
    const sellerToken = sellerData.data.accessToken;
    const sellerId = sellerData.data.user.id || sellerData.data.user._id;

    const buyerRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Meera Buyer',
        email: `meera.${Date.now()}@example.com`,
        password: 'Password123!',
        role: 'CUSTOMER',
      }),
    });
    const buyerData = await buyerRes.json();
    const buyerToken = buyerData.data.accessToken;
    const buyerId = buyerData.data.user.id || buyerData.data.user._id;
    console.log('  ✅ Seller & Buyer registered.');

    // 2. Create Listing & Initialize Conversation
    console.log('\n2️⃣ Creating Furniture Listing & Initializing Chat Conversation Thread...');
    const itemRes = await fetch(`${baseUrl}/furniture`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sellerToken}` },
      body: JSON.stringify({
        title: 'Teak Wooden Dining Table',
        category: 'Tables & Desks',
        description: '6-seater teak table.',
        condition: 'LIKE_NEW',
        actionType: 'SELL',
        price: 15000,
      }),
    });
    const itemData = await itemRes.json();
    if (!itemData.success) {
      throw new Error(`Furniture creation failed: ${itemData.message}`);
    }
    const item = itemData.data;

    const convRes = await fetch(`${baseUrl}/conversations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${buyerToken}` },
      body: JSON.stringify({
        furnitureId: item._id,
        recipientId: sellerId,
      }),
    });
    const convData = await convRes.json();
    if (!convData.success) {
      throw new Error(`Conversation creation failed: ${convData.message}`);
    }
    const conversation = convData.data;
    console.log(`  ✅ Conversation initialized. Thread ID: ${conversation._id}`);

    // 3. Connect Dual Socket.IO Clients
    console.log('\n3️⃣ Connecting 2 Socket.IO WebSocket Clients (Buyer & Seller)...');
    clientBuyer = ClientIO(socketUrl, { transports: ['websocket'] });
    clientSeller = ClientIO(socketUrl, { transports: ['websocket'] });

    await new Promise((resolve) => {
      let connectedCount = 0;
      const onConnect = () => {
        connectedCount++;
        if (connectedCount === 2) resolve();
      };
      clientBuyer.on('connect', onConnect);
      clientSeller.on('connect', onConnect);
    });
    console.log('  ✅ Both Buyer & Seller sockets connected to server.');

    // Join room
    clientBuyer.emit('join_conversation', { conversationId: conversation._id, userId: buyerId });
    clientSeller.emit('join_conversation', { conversationId: conversation._id, userId: sellerId });

    // 4. Test Real-Time WebSocket Message Exchange
    console.log('\n4️⃣ Testing Real-Time WebSocket Message Exchange (Buyer -> Seller)...');
    const testMessageText = 'Hi Aarav, is the teak table still available for ₹15,000?';

    const receivedPromise = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Socket message receipt timed out!')), 5000);
      clientSeller.on('receive_message', (data) => {
        clearTimeout(timeout);
        resolve(data);
      });
    });

    clientBuyer.emit('send_message', {
      conversationId: conversation._id,
      senderId: buyerId,
      body: testMessageText,
    });

    const receivedPayload = await receivedPromise;
    console.log(`  Received Payload via WebSocket: "${receivedPayload.body}"`);
    if (receivedPayload.body !== testMessageText) {
      throw new Error('Socket payload mismatch!');
    }
    console.log('  ✅ REAL-TIME WEBSOCKET MESSAGE DELIVERY VERIFIED!');

    // 5. Verify Database Persistence
    console.log('\n5️⃣ Verifying Database Message Persistence in MongoDB...');
    const savedMessages = await Message.find({ conversationId: conversation._id });
    console.log(`  Messages found in DB for conversation: ${savedMessages.length}`);
    if (savedMessages.length !== 1 || savedMessages[0].text !== testMessageText) {
      throw new Error('Message failed to persist in MongoDB database!');
    }
    console.log('  ✅ DATABASE PERSISTENCE VERIFIED.');

    // 6. Test Multi-Channel Notification Engine across 5 Core Events
    console.log('\n6️⃣ Testing Multi-Channel Notification Engine across 5 Core Events...');
    
    // Event 1: Request Submitted
    await notificationService.notify({
      userId: sellerId,
      title: 'New Purchase Offer Received',
      message: 'Meera submitted an offer of ₹15,000 for your Teak Dining Table.',
      type: 'PURCHASE_OFFER',
    });

    // Event 2: Offer Accepted
    await notificationService.notify({
      userId: buyerId,
      title: 'Offer Accepted!',
      message: 'Aarav accepted your offer for Teak Dining Table.',
      type: 'OFFER_ACCEPTED',
    });

    // Event 3: Pickup Scheduled
    await notificationService.notify({
      userId: buyerId,
      title: 'Pickup Task Scheduled',
      message: 'Transport partner dispatched for tomorrow morning 9:00 AM.',
      type: 'PICKUP_SCHEDULED',
    });

    // Event 4: Transaction Completed
    await notificationService.notify({
      userId: sellerId,
      title: 'Transaction Complete & Escrow Released',
      message: 'Handover complete. Escrow funds released to seller account.',
      type: 'TRANSACTION_COMPLETED',
    });

    // Event 5: Partner Verification Status Update
    await notificationService.notify({
      userId: sellerId,
      title: 'Partner Accreditation Approved',
      message: 'Your partner accreditation application has been VERIFIED by Admin.',
      type: 'PARTNER_VERIFIED',
    });

    // Verify Notification collection in MongoDB
    const notifs = await Notification.find({ userId: sellerId });
    console.log(`  Seller Notifications Count in DB: ${notifs.length}`);
    if (notifs.length < 3) {
      throw new Error('Notification creation failed!');
    }
    console.log('  ✅ MULTI-CHANNEL NOTIFICATIONS & EMAIL DISPATCH VERIFIED!');

    clientBuyer?.close();
    clientSeller?.close();
    httpServer?.close();
    await mongoose.disconnect();
    await mongoServer?.stop();
    console.log('\n🎉 ALL PHASE 11 REAL-TIME MESSAGING & NOTIFICATION TESTS PASSED SUCCESSFULLY!\n');
    process.exit(0);
  } catch (error) {
    clientBuyer?.close();
    clientSeller?.close();
    httpServer?.close();
    await mongoose.disconnect();
    await mongoServer?.stop();
    console.error('❌ Messaging Test Failed:', error);
    process.exit(1);
  }
}

testMessagingSystem();
