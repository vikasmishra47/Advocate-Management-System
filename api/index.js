const path = require('path');
const Module = require('module');

const serverModules = path.join(__dirname, '..', 'server', 'node_modules');
module.paths.unshift(serverModules);
process.env.NODE_PATH = [serverModules, process.env.NODE_PATH].filter(Boolean).join(path.delimiter);
Module._initPaths();

const { createApp } = require('../server/app');
const { connectDB, isConnected } = require('../server/config/db');
const { ensureDemoUsers } = require('../server/utils/ensureDemoUsers');

process.env.UPLOAD_DIR = process.env.UPLOAD_DIR || '/tmp/legalhelp-uploads';
process.env.DISABLE_CRON = process.env.DISABLE_CRON || '1';
if (!process.env.MONGO_URI && process.env.MONGODB_URI) {
  process.env.MONGO_URI = process.env.MONGODB_URI;
}

let app;
let initPromise;

function missingConfigMessage() {
  const missing = ['MONGO_URI', 'JWT_SECRET'].filter((key) => !process.env[key]);
  if (!missing.length) return '';
  return `API is not configured (${missing.join(', ')}). Add these on the Vercel project, then redeploy.`;
}

function restoreOriginalUrl(req) {
  const headerPath = req.headers['x-invoke-path'] || req.headers['x-vercel-original-url'];
  if (headerPath && typeof headerPath === 'string') {
    const url = headerPath.startsWith('/') ? headerPath : `/${headerPath}`;
    if (url.startsWith('/api') || url.startsWith('/uploads')) {
      req.url = url;
    }
  }
}

async function getApp() {
  if (app) return app;
  if (!initPromise) {
    initPromise = (async () => {
      const missing = missingConfigMessage();
      if (missing) {
        const err = new Error(missing);
        err.status = 503;
        throw err;
      }
      if (!isConnected()) {
        await connectDB(process.env.MONGO_URI);
      }
      if (process.env.SEED_DEMO_USERS === '1') {
        await ensureDemoUsers();
      }
      app = createApp();
      return app;
    })().catch((err) => {
      initPromise = undefined;
      throw err;
    });
  }
  return initPromise;
}

module.exports = async (req, res) => {
  try {
    restoreOriginalUrl(req);
    const expressApp = await getApp();
    return expressApp(req, res);
  } catch (err) {
    const status = err.status || 503;
    if (!res.headersSent) {
      res.statusCode = status;
      res.setHeader('content-type', 'application/json');
      res.end(
        JSON.stringify({
          success: false,
          message: err.message || 'API unavailable',
        })
      );
    }
  }
};
