const dotenv = require('dotenv');
const path = require('path');

// Load environment variables from .env file
dotenv.config({ path: path.join(__dirname, '../../.env') });

const env = process.env.NODE_ENV || 'development';

const baseConfig = {
  // App configuration
  app: {
    env,
    port: process.env.PORT || 5000,
    name: process.env.APP_NAME || 'Temp Email Service',
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  },
  
  // JWT configuration
  jwt: {
    secret: process.env.JWT_SECRET || 'temp-email-secret-key',
    expiresIn: process.env.JWT_EXPIRES_IN || '30d',
    cookieExpiresIn: process.env.JWT_COOKIE_EXPIRES_IN || 30, // days
  },
  
  // Rate limiting
  rateLimit: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: process.env.RATE_LIMIT_MAX || 100, // limit each IP to 100 requests per windowMs
  },
  
  // MongoDB configuration
  db: {
    uri: process.env.MONGO_URI || 'mongodb://localhost:27017/temp-email',
    options: {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      useCreateIndex: true,
      useFindAndModify: false,
    },
  },
  
  // Email configuration (for future use)
  email: {
    from: process.env.EMAIL_FROM || 'Temp Email Service <noreply@tempemail.com>',
    smtp: {
      host: process.env.SMTP_HOST || 'smtp.sendgrid.net',
      port: process.env.SMTP_PORT || 587,
      auth: {
        user: process.env.SMTP_USERNAME,
        pass: process.env.SMTP_PASSWORD,
      },
    },
  },
};

// Environment-specific overrides
const envConfig = {
  development: {
    // Development-specific config
  },
  
  test: {
    port: 0, // Use random port for tests
    db: {
      uri: process.env.TEST_MONGO_URI || 'mongodb://localhost:27017/temp-email-test',
    },
  },
  
  production: {
    // Production-specific config
    rateLimit: {
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: process.env.RATE_LIMIT_MAX || 200,
    },
  },
};

// Merge base config with environment-specific config
const config = {
  ...baseConfig,
  ...(envConfig[env] || {}),
};

// Validate required configuration
const requiredConfig = [
  'JWT_SECRET',
  'MONGO_URI',
];

requiredConfig.forEach((key) => {
  if (!process.env[key] && !key.split('.').reduce((obj, k) => obj && obj[k], config)) {
    throw new Error(`Required environment variable ${key} is not set`);
  }
});

module.exports = config;
