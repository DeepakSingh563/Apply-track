const app = require('./app');
const { env, validateEnv } = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');

async function startServer() {
  validateEnv();
  const conn = await connectDB();
  console.log(`[DB] Connected to MongoDB (database: ${conn.name})`);

  const server = app.listen(env.port, () => {
    console.log(`[API] ApplyTrack server listening on port ${env.port} (${env.nodeEnv})`);
  });

  const shutdown = async (signal) => {
    console.log(`[API] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('[FATAL] Failed to start ApplyTrack server:', err.message);
  process.exit(1);
});
