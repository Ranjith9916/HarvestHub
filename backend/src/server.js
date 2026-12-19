const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const cron = require('node-cron');
const app = require('./app');
const { connectDB, disconnectDB, mongoose } = require('../../database/config/db');
const { syncMandiPrices } = require('./services/mandiSyncService');

const PORT = Number(process.env.PORT) || 5000;
const RETRY_INTERVAL_MS = 5000;
const DEFAULT_CRON = '0 6 * * *';

let retryTimer = null;
let mandiSyncTask = null;
let isConnecting = false;

async function attemptDatabaseConnection() {
  if (isConnecting || mongoose.connection.readyState === 1) return;
  isConnecting = true;
  try {
    await connectDB();
    console.log('Connected to MongoDB.');
  } catch (err) {
    console.error(
      `MongoDB connection failed (${err.message}). Retrying in ${RETRY_INTERVAL_MS / 1000}s...`
    );
  } finally {
    isConnecting = false;
  }
}

function registerMandiSyncCron() {
  const rawExpr = String(process.env.MANDI_SYNC_CRON || DEFAULT_CRON).trim();
  const scheduleExpr = cron.validate(rawExpr) ? rawExpr : DEFAULT_CRON;

  mandiSyncTask = cron.schedule(scheduleExpr, async () => {
    if (mongoose.connection.readyState !== 1) return;
    try {
      const summary = await syncMandiPrices();
      console.log('[MandiSync Cron]', JSON.stringify(summary));
    } catch (err) {
      console.error('[MandiSync Cron] Unexpected error:', err.message);
    }
  });

  console.log(`Scheduled daily APMC mandi sync cron (${scheduleExpr}).`);
}

async function startServer() {
  const server = app.listen(PORT, () => {
    console.log(`HarvestHub API listening on port ${PORT}`);
  });

  await attemptDatabaseConnection();
  retryTimer = setInterval(() => {
    if (mongoose.connection.readyState === 0) {
      attemptDatabaseConnection();
    }
  }, RETRY_INTERVAL_MS);

  registerMandiSyncCron();

  const shutdown = async () => {
    if (retryTimer) clearInterval(retryTimer);
    if (mandiSyncTask) mandiSyncTask.stop();
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start HarvestHub server:', err);
  process.exit(1);
});
