
import 'dotenv/config';
import app from './app.js';

import { prisma } from './config/database.js';
import { redis } from './config/redis.js';

const port = Number(process.env.PORT ?? 5000);

async function startServer() {
  try {
    await prisma.$connect();
    console.log('PostgreSQL connected successfully');

    await redis.ping();
    console.log('Redis connection verified: PONG');

    app.listen(port, '0.0.0.0', () => {
      console.log(`Backend listening on port ${port}`);
    });
  } catch (error) {
    console.error('Server startup failed:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

startServer();
