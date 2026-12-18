const path = require('path');

require('dotenv').config({
  path: path.join(__dirname, '..', '.env'),
});

const required = ['MONGO_URI', 'JWT_SECRET'];
const LOCAL_CLIENT = 'http://localhost:5173';

function normalizeOrigin(value) {
  return String(value || '')
    .trim()
    .replace(/\/+$/, '');
}

function vercelOrigins() {
  return [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL]
    .filter(Boolean)
    .map((value) => `https://${String(value).replace(/^https?:\/\//, '')}`);
}

function isProjectVercelOrigin(origin) {
  return /^https:\/\/advocate-management-system[a-z0-9-]*\.vercel\.app$/i.test(origin);
}

/** Comma-separated CLIENT_URL plus local Vite origin (dev only). Used by CORS. */
function parseClientOrigins() {
  const fromEnv = String(process.env.CLIENT_URL || '')
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);
  const origins = [...fromEnv, ...vercelOrigins()];
  const isProd = (process.env.NODE_ENV || 'development') === 'production';
  if (!isProd) {
    origins.unshift(LOCAL_CLIENT);
  }
  return [...new Set(origins)];
}

function isLocalOrigin(origin) {
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
}

/** Public frontend origin for e-sign / email links (not CORS). */
function primaryClientUrl() {
  const fromEnv = String(process.env.CLIENT_URL || '')
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);
  if (!fromEnv.length) return LOCAL_CLIENT;
  const isProd = (process.env.NODE_ENV || 'development') === 'production';
  if (isProd) {
    const remote = fromEnv.find((origin) => !isLocalOrigin(origin));
    if (remote) return remote;
  }
  return fromEnv[0];
}

function loadEnv() {
  if (!process.env.MONGO_URI && process.env.MONGODB_URI) {
    process.env.MONGO_URI = process.env.MONGODB_URI;
  }

  const missing = required.filter((key) => !process.env[key]);
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  const nodeEnv = process.env.NODE_ENV || 'development';
  if (nodeEnv === 'production' && !String(process.env.CLIENT_URL || '').trim()) {
    throw new Error('Missing required environment variables: CLIENT_URL');
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (nodeEnv === 'production' && String(jwtSecret).length < 16) {
    throw new Error('JWT_SECRET must be at least 16 characters in production');
  }

  const mongoUri = process.env.MONGO_URI;
  if (nodeEnv === 'production' && /127\.0\.0\.1|localhost/i.test(String(mongoUri))) {
    throw new Error(
      'MONGO_URI must be a MongoDB Atlas URI in production. localhost/127.0.0.1 is not reachable on Render.'
    );
  }

  return {
    port: Number(process.env.PORT) || 5000,
    nodeEnv,
    mongoUri,
    jwtSecret,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
    clientUrl: primaryClientUrl(),
    uploadDir: process.env.UPLOAD_DIR || 'uploads',
  };
}

module.exports = { loadEnv, parseClientOrigins, primaryClientUrl, isProjectVercelOrigin };
