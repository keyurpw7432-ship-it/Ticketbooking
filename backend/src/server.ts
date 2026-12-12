import { createApp } from './app';
import { loadConfig } from './config/env';
import { createDatabase } from './db/database';
import { seedDatabase } from './db/seed';

async function startServer(): Promise<void> {
  const config = loadConfig();
  const db = createDatabase(config.databasePath);

  await seedDatabase(db, config);

  const app = createApp({
    db,
    jwtSecret: config.jwtSecret,
    corsOrigin: config.corsOrigin
  });

  app.listen(config.port, () => {
    console.log(`Ticket Booking API listening on http://localhost:${config.port}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
