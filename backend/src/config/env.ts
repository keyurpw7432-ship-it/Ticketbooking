import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

export interface AppConfig {
  port: number;
  jwtSecret: string;
  databasePath: string;
  corsOrigin: string;
  adminEmail: string;
  adminPassword: string;
  adminName: string;
}

export function loadConfig(): AppConfig {
  return {
    port: Number(process.env.PORT ?? 5000),
    jwtSecret: process.env.JWT_SECRET ?? 'dev-secret-change-in-production',
    databasePath: process.env.DATABASE_PATH ?? path.resolve(process.cwd(), 'data', 'ticket_booking.sqlite'),
    corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
    adminEmail: process.env.ADMIN_EMAIL ?? 'admin@ticketbook.com',
    adminPassword: process.env.ADMIN_PASSWORD ?? 'Admin@123',
    adminName: process.env.ADMIN_NAME ?? 'System Admin'
  };
}
