import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';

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
import { initializeChatSockets } from './sockets/chatSocket.js';
import { logger } from './utils/logger.js';
import { initSentry, sentryErrorHandler } from './utils/sentry.js';
import { runMigrations } from './db/migrate.js';
import { dbService } from './services/dbService.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

// Initialize Sentry Exception Tracking
initSentry(app);

// Startup Database Connectivity Test & Migration Runner
const initializeDatabase = async () => {
  await dbService.testConnection();
  await runMigrations();
  logger.info('🐬 MySQL Relational Database Initialization Complete!');
};

initializeDatabase();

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

// Security Middlewares
app.use(helmet({
  contentSecurityPolicy: false, // Allowed for Swagger UI inline scripts
}));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // Limit each IP to 300 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'error',
    message: 'Too many requests from this IP. Please try again after 15 minutes.',
  },
});

app.use('/api/', apiLimiter);

// Core Middlewares
app.use(cors({
  origin: CLIENT_ORIGIN,
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Winston HTTP Request Logger
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.url} - IP: ${req.ip}`);
  next();
});

// Health check endpoint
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

  // Close HTTP Server & WebSockets
  server.close(async () => {
    logger.info('HTTP Server & Socket.IO connections closed.');

    // Close MySQL Connection Pool
    await dbService.closePool();
    logger.info('👋 Graceful shutdown complete. Exiting process.');
    process.exit(0);
  });

  // Force exit after 10 seconds if shutdown hangs
  setTimeout(() => {
    logger.error('Could not close connections in time. Forcing exit.');
    process.exit(1);
  }, 10000);
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

server.listen(PORT, () => {
  logger.info(`🚀 ReHome Backend & Socket.IO listening on port ${PORT}`);
  logger.info(`🐬 MySQL Relational Database Layer & Connection Pool Active`);
  logger.info(`🛡️ Security: Helmet HTTP Headers & Express Rate Limiter Active`);
  logger.info(`📡 Health Check URL: http://localhost:${PORT}/api/health`);
  logger.info(`📖 Swagger API Docs: http://localhost:${PORT}/api/docs`);
  logger.info(`🤖 AI Features Engine: http://localhost:${PORT}/api/v1/ai`);
});
