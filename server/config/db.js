const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const MAX_RETRIES = 5;
const RETRY_MS = 3000;
// Keep this outside `server/` so `node --watch` does not restart on WiredTiger writes.
const MEMORY_DATA_DIR = path.join(__dirname, '..', '..', '.mongo-data');

let memoryServer;

async function connectUri(uri) {
  mongoose.set('strictQuery', true);
  const isProd = (process.env.NODE_ENV || 'development') === 'production';
  const timeoutMs = process.env.VERCEL || isProd ? 10000 : 3000;
  await mongoose.connect(uri, { serverSelectionTimeoutMS: timeoutMs });
  console.log(`MongoDB connected (${mongoose.connection.name})`);
}

async function startMemoryMongo() {
  let MongoMemoryServer;
  try {
    ({ MongoMemoryServer } = require('mongodb-memory-server'));
  } catch {
    throw new Error(
      'MongoDB is not running. Start MongoDB locally, or install mongodb-memory-server.'
    );
  }

  fs.mkdirSync(MEMORY_DATA_DIR, { recursive: true });
  memoryServer = await MongoMemoryServer.create({
    instance: {
      port: 27017,
      dbName: 'advocate_management',
      dbPath: MEMORY_DATA_DIR,
      storageEngine: 'wiredTiger',
    },
  });

  await connectUri(memoryServer.getUri('advocate_management'));
  console.log('Embedded MongoDB is running on mongodb://127.0.0.1:27017 (development fallback)');
}

async function connectDB(uri, attempt = 1) {
  const isDev = (process.env.NODE_ENV || 'development') !== 'production';

  try {
    await connectUri(uri);
  } catch (err) {
    console.error(`MongoDB connection failed (attempt ${attempt}/${MAX_RETRIES}): ${err.message}`);

    if (isDev) {
      console.warn('Local MongoDB is not running. Starting an embedded MongoDB for development...');
      try {
        await startMemoryMongo();
        return;
      } catch (memErr) {
        console.error(`Embedded MongoDB failed: ${memErr.message}`);
        throw err;
      }
    }

    if (attempt >= MAX_RETRIES) {
      throw err;
    }
    await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
    return connectDB(uri, attempt + 1);
  }
}

function isConnected() {
  return mongoose.connection.readyState === 1;
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = undefined;
  }
}

module.exports = { connectDB, disconnectDB, isConnected };
