import { env } from './config/env.js';
import { checkDatabaseHealth, disconnectDatabase } from './config/database.js';
import { createApp } from './app.js';

const app = createApp();

const server = app.listen(env.port, '0.0.0.0', async () => {
  console.log(`[server] DataStraw Workforce API listening on port ${env.port} (${env.nodeEnv})`);
  const db = await checkDatabaseHealth();
  if (db.ok) {
    console.log('[server] PostgreSQL connection verified.');
  } else {
    console.error('[server] PostgreSQL health check failed on startup:', db.error);
  }
});

async function gracefulShutdown(signal) {
  console.log(`[server] Received ${signal}. Closing server...`);
  const forceTimer = setTimeout(() => {
    console.error('[server] Forced shutdown after timeout.');
    process.exit(1);
  }, 10000);
  forceTimer.unref?.();

  server.close(async () => {
    await disconnectDatabase();
    clearTimeout(forceTimer);
    process.exit(0);
  });
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
