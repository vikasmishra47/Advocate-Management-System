const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const { loadEnv } = require('./config/env');
const { connectDB } = require('./config/db');
const { createApp } = require('./app');
const { startScheduler } = require('./jobs/scheduler');

async function start() {
  const env = loadEnv();
  await connectDB(env.mongoUri);
  const app = createApp();
  startScheduler();
  app.listen(env.port, () => {
    console.log(`Advocate API listening on http://localhost:${env.port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
