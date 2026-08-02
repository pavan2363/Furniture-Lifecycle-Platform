import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
import authRoutes from './routes/auth.js';
import furnitureRoutes from './routes/furniture.js';
import purchaseRoutes from './routes/purchaseRequests.js';
import donationRoutes from './routes/donations.js';
import recyclingRoutes from './routes/recycling.js';
import disposalRoutes from './routes/disposal.js';
import conversationRoutes from './routes/conversations.js';
import notificationRoutes from './routes/notifications.js';
import paymentRoutes from './routes/payments.js';
import adminRoutes from './routes/admin.js';
import swaggerRoutes from './routes/swagger.js';
import aiRoutes from './routes/ai.js';
import emailRoutes from './routes/email.js';
import { verifySmtpConnection } from './config/smtp.js';
import { initializeChatSockets } from './sockets/chatSocket.js';
import { logger } from './utils/logger.js';
import { initSentry, sentryErrorHandler } from './utils/sentry.js';
import { dbService } from './services/dbService.js';
import { dbConfig } from './config/database.js';

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

// Initialize Sentry Exception Tracking
initSentry(app);

// Core Middlewares
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: CLIENT_ORIGIN, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'error',
    message: 'Too many requests from this IP. Please try again after 15 minutes.',
  },
});

app.use('/api/', apiLimiter);

// Winston HTTP Request Logger
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.url} - IP: ${req.ip}`);
  next();
});

// Database Health Check Endpoint GET /api/health/database
app.get('/api/health/database', (req, res) => {
  const isLive = dbService.isLiveConnected();
  if (isLive) {
    return res.status(200).json({
      status: 'connected',
      database: dbConfig.database,
      tables: dbService.getTableCount(),
      pool: 'active',
    });
  } else {
    return res.status(503).json({
      status: 'disconnected',
      database: dbConfig.database,
      tables: 0,
      pool: 'inactive',
      error: 'Unable to connect to MySQL. Check MYSQL_HOST, MYSQL_PORT, MYSQL_USER and MYSQL_PASSWORD.',
    });
  }
});

// Overall API Health Check Endpoint
app.get('/api/health', (req, res) => {
  const memoryUsageMB = Math.round(process.memoryUsage().heapUsed / 1024 / 1024);

  res.status(200).json({
    status: 'ok',
    service: 'rehome-lifecycle-api',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    database: {
      type: 'MySQL',
      status: dbService.isLiveConnected() ? 'connected' : 'memory_driver',
      name: dbConfig.database,
      host: dbConfig.host,
    },
    memory: {
      heapUsedMB: memoryUsageMB,
    },
  });
});

// Swagger UI API Documentation Route
app.use('/api/docs', swaggerRoutes);

// API Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/auth', authRoutes);

app.use('/api/v1/furniture', furnitureRoutes);
app.use('/api/v1/listings', furnitureRoutes);

app.use('/api/v1/purchase-requests', purchaseRoutes);
app.use('/api/v1/donations', donationRoutes);
app.use('/api/v1/recycling', recyclingRoutes);
app.use('/api/v1/disposal', disposalRoutes);

app.use('/api/v1/conversations', conversationRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/payments', paymentRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/ai', aiRoutes);

// Phase 3 & 4: Email Verification Routes
app.use('/api/v1/email', emailRoutes);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    status: 'error',
    message: `Route ${req.originalUrl} not found`
  });
});

// Sentry Error Handler Middleware
app.use(sentryErrorHandler);

// Global Error Handler
app.use((err, req, res, next) => {
  logger.error(`Unhandled Error on ${req.method} ${req.url}: ${err.message}`, { stack: err.stack });
  res.status(err.status || 500).json({
    status: 'error',
    message: err.message || 'Internal Server Error'
  });
});

// Graceful Shutdown Handler for SIGINT & SIGTERM
const gracefulShutdown = async (signal) => {
  logger.info(`Received ${signal}. Initiating graceful shutdown...`);

  server.close(async () => {
    logger.info('HTTP Server & Socket.IO connections closed.');
    await dbService.closePool();
    logger.info('👋 Graceful shutdown complete. Exiting process.');
    process.exit(0);
  });

  setTimeout(() => {
    logger.error('Could not close connections in time. Forcing exit.');
    process.exit(1);
  }, 10000);
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: CLIENT_ORIGIN,
    credentials: true,
  },
});

// Initialize Socket.IO Handlers
initializeChatSockets(io);
app.set('io', io);

// Start Database Auto-Initialization & Express Server
const startServer = async () => {
  const dbResult = await dbService.testConnection();
  await verifySmtpConnection();

  server.listen(PORT, () => {
    console.log('\n====================================');
    console.log('Furniture Lifecycle Platform');
    console.log('====================================');
    if (dbResult.success) {
      console.log('✓ MySQL Database Online');
      console.log('✓ Database Verified');
      console.log('✓ Tables Verified');
      console.log('✓ Database Ready');
    } else {
      console.log('⚠️ MySQL Database Offline');
      if (dbResult.error) {
        console.log(`   Reason: ${dbResult.error.message}`);
        if (dbResult.error.code) {
          console.log(`   Code: ${dbResult.error.code} | Errno: ${dbResult.error.errno}`);
        }
      }
    }
    console.log('✓ Express Server Running');
    console.log('====================================\n');
  });
};

startServer();
