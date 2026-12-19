import mongoose from 'mongoose';
import app from './app.js';
import { config } from './config/env.js';

await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 10000 });
const server = app.listen(config.port, () =>
  console.log(`CloudCost API listening on port ${config.port}`),
);

async function shutdown() {
  server.close(async () => {
    await mongoose.disconnect();
    process.exit(0);
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
