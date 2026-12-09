import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import { env } from './env.js';

const LOCAL_DB_PATH = path.resolve(import.meta.dirname, '../../.data/db');

/**
 * Connects Mongoose to MongoDB and returns a function that closes the connection.
 *
 * - With MONGODB_URI set (Atlas, a local mongod, Docker...), it connects there.
 * - Without it, outside production, it starts a local MongoDB through mongodb-memory-server
 *   that stores its data in server/.data/db, so the app runs without installing MongoDB.
 *   (Production refuses to start without MONGODB_URI; see config/env.js.)
 */
export async function connectDatabase() {
  mongoose.set('strictQuery', true);

  if (env.MONGODB_URI) {
    await mongoose.connect(env.MONGODB_URI);
    console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
    return () => mongoose.disconnect();
  }

  // Imported lazily: it is a dev dependency and is never needed in production.
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  fs.mkdirSync(LOCAL_DB_PATH, { recursive: true });

  const mongod = await MongoMemoryServer.create({
    instance: { dbPath: LOCAL_DB_PATH, storageEngine: 'wiredTiger' },
  });
  await mongoose.connect(mongod.getUri('interntrack'));
  console.log(
    `No MONGODB_URI set, so using a local MongoDB (data in ${path.relative(process.cwd(), LOCAL_DB_PATH)})`,
  );

  return async () => {
    await mongoose.disconnect();
    await mongod.stop({ doCleanup: false });
  };
}
