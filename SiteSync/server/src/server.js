const app = require('./app');
const env = require('./config/env');
const prisma = require('./config/prisma');

async function startServer() {
  try {
    await prisma.$connect();
    console.log('[SiteSync] Connected to PostgreSQL via Prisma');

    const server = app.listen(env.port, () => {
      console.log(`[SiteSync] API server running at http://localhost:${env.port}`);
    });

    const shutdown = async () => {
      console.log('[SiteSync] Shutting down gracefully...');
      server.close(async () => {
        await prisma.$disconnect();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('[SiteSync] Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
