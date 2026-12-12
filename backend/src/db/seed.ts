import { DatabaseSync } from 'node:sqlite';
import { AppConfig, loadConfig } from '../config/env';
import { EventRepository } from '../repositories/eventRepository';
import { UserRepository } from '../repositories/userRepository';
import { AuthService } from '../services/authService';
import { createDatabase } from './database';

function futureIso(daysFromNow: number, hourUtc = 18): string {
  const date = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
  date.setUTCHours(hourUtc, 0, 0, 0);
  return date.toISOString();
}

/**
 * Ensures the default admin user exists and populates sample upcoming events if empty.
 */
export async function seedDatabase(db: DatabaseSync, config: AppConfig): Promise<void> {
  const userRepo = new UserRepository(db);
  const authService = new AuthService(userRepo, config.jwtSecret);

  await authService.ensureUserWithRole({
    name: config.adminName,
    email: config.adminEmail,
    password: config.adminPassword,
    role: 'admin'
  });

  const eventRepo = new EventRepository(db);
  const existingEvents = eventRepo.listAll();
  if (existingEvents.length === 0) {
    const samples = [
      {
        eventCode: 'CON-2026-01',
        name: 'Midnight Symphony & Neon Strings',
        venue: 'Grand Philharmonic Hall',
        category: 'concert',
        dateTime: futureIso(5, 19),
        ticketPrice: 75,
        seatsAvailable: 120
      },
      {
        eventCode: 'CONF-2026-02',
        name: 'Full-Stack & AI Engineering Summit',
        venue: 'Metro Convention Center',
        category: 'conference',
        dateTime: futureIso(10, 9),
        ticketPrice: 149,
        seatsAvailable: 250
      },
      {
        eventCode: 'SPT-2026-03',
        name: 'Championship Finals: Titans vs Falcons',
        venue: 'National Dome Stadium',
        category: 'sports',
        dateTime: futureIso(14, 17),
        ticketPrice: 95,
        seatsAvailable: 400
      },
      {
        eventCode: 'THT-2026-04',
        name: 'The Glass Horizon — Live Stage Play',
        venue: 'Royal Lyric Theatre',
        category: 'theatre',
        dateTime: futureIso(21, 20),
        ticketPrice: 55,
        seatsAvailable: 60
      }
    ];

    for (const sample of samples) {
      eventRepo.create(sample);
    }
  }
}

if (require.main === module) {
  const config = loadConfig();
  const db = createDatabase(config.databasePath);
  seedDatabase(db, config)
    .then(() => {
      console.log(`Database seeded successfully at ${config.databasePath}`);
      db.close();
    })
    .catch((err) => {
      console.error('Database seed failed:', err);
      db.close();
      process.exit(1);
    });
}
