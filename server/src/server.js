import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';

async function main() {
  const closeDatabase = await connectDatabase();
  const app = createApp();

  const server = app.listen(env.PORT, (error) => {
    if (error) {
      console.error(`Could not listen on port ${env.PORT}:`, error.message);
      process.exit(1);
    }
    console.log(`API listening on http://localhost:${env.PORT}`);
  });

  // Finish in-flight requests and close MongoDB cleanly on Ctrl+C or when the host stops the app.
  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down`);
    setTimeout(() => process.exit(1), 10_000).unref(); // don't hang forever
    server.close(async () => {
      await closeDatabase();
      process.exit(0);
    });
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

main().catch((error) => {
  console.error('Failed to start the server:', error);
  process.exit(1);
});
