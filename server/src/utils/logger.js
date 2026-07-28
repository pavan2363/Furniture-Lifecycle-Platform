import winston from 'winston';

const isProduction = process.env.NODE_ENV === 'production';

/**
 * Winston Structured Logger Utility
 */
export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || (isProduction ? 'info' : 'debug'),
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.splat(),
    isProduction
      ? winston.format.json()
      : winston.format.combine(
          winston.format.colorize(),
          winston.format.printf(({ level, message, timestamp, stack }) => {
            return `[${timestamp}] ${level}: ${message}${stack ? `\n${stack}` : ''}`;
          })
        )
  ),
  defaultMeta: { service: 'furniture-lifecycle-api' },
  transports: [
    new winston.transports.Console(),
  ],
});
