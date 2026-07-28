import * as Sentry from '@sentry/node';

/**
 * Initialize Sentry Exception Tracking
 */
export const initSentry = (app) => {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) {
    console.log('ℹ️ Sentry DSN not configured. Exception tracking operating in mock mode.');
    return;
  }

  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV || 'development',
    tracesSampleRate: 1.0,
  });

  console.log('🛡️ Sentry Error Tracking initialized successfully.');
};

/**
 * Sentry Express Error Handler Middleware
 */
export const sentryErrorHandler = (err, req, res, next) => {
  if (process.env.SENTRY_DSN) {
    Sentry.captureException(err);
  }
  next(err);
};
