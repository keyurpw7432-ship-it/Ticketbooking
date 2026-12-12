import { DatabaseSync, SQLInputValue } from 'node:sqlite';
import {
  CreateEventInput,
  EventRecord,
  EventSearchFilters,
  UpdateEventInput
} from '../types';

interface EventRow {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
  created_at: string;
  updated_at: string;
}

/**
 * Encapsulates SQLite persistence operations for events.
 */
export class EventRepository {
  constructor(private readonly db: DatabaseSync) {}

  findById(id: number): EventRecord | null {
    const stmt = this.db.prepare('SELECT * FROM events WHERE id = ?');
    const row = stmt.get(id) as EventRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  findByEventCodeCaseInsensitive(eventCode: string): EventRecord | null {
    const stmt = this.db.prepare('SELECT * FROM events WHERE UPPER(event_code) = UPPER(?)');
    const row = stmt.get(eventCode) as EventRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  listUpcoming(nowIso: string): EventRecord[] {
    const stmt = this.db.prepare(
      'SELECT * FROM events WHERE date_time > ? ORDER BY date_time ASC'
    );
    const rows = stmt.all(nowIso) as unknown as EventRow[];
    return rows.map((row) => this.mapRow(row));
  }

  listAll(): EventRecord[] {
    const stmt = this.db.prepare('SELECT * FROM events ORDER BY date_time ASC');
    const rows = stmt.all() as unknown as EventRow[];
    return rows.map((row) => this.mapRow(row));
  }

  search(filters: EventSearchFilters, nowIso: string): EventRecord[] {
    const conditions: string[] = [];
    const params: SQLInputValue[] = [];

    if (!filters.includePast) {
      conditions.push('date_time > ?');
      params.push(nowIso);
    }

    if (filters.name) {
      conditions.push('LOWER(name) LIKE ?');
      params.push(`%${filters.name.toLowerCase()}%`);
    }

    if (filters.venue) {
      conditions.push('LOWER(venue) LIKE ?');
      params.push(`%${filters.venue.toLowerCase()}%`);
    }

    if (filters.category) {
      conditions.push('LOWER(category) LIKE ?');
      params.push(`%${filters.category.toLowerCase()}%`);
    }

    if (filters.startDate) {
      conditions.push('date_time >= ?');
      params.push(filters.startDate);
    }

    if (filters.endDate) {
      conditions.push('date_time <= ?');
      params.push(filters.endDate);
    }

    if (filters.minPrice !== undefined) {
      conditions.push('ticket_price >= ?');
      params.push(filters.minPrice);
    }

    if (filters.maxPrice !== undefined) {
      conditions.push('ticket_price <= ?');
      params.push(filters.maxPrice);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `SELECT * FROM events ${whereClause} ORDER BY date_time ASC`;
    const stmt = this.db.prepare(sql);
    const rows = stmt.all(...params) as unknown as EventRow[];
    return rows.map((row) => this.mapRow(row));
  }

  create(input: CreateEventInput): EventRecord {
    const now = new Date().toISOString();
    const stmt = this.db.prepare(`
      INSERT INTO events (
        event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      input.eventCode,
      input.name,
      input.venue,
      input.category,
      input.dateTime,
      input.ticketPrice,
      input.seatsAvailable,
      now,
      now
    );

    return this.findById(Number(result.lastInsertRowid))!;
  }

  update(id: number, updates: UpdateEventInput): EventRecord | null {
    const existing = this.findById(id);
    if (!existing) {
      return null;
    }

    const now = new Date().toISOString();
    const next: CreateEventInput = {
      eventCode: updates.eventCode ?? existing.eventCode,
      name: updates.name ?? existing.name,
      venue: updates.venue ?? existing.venue,
      category: updates.category ?? existing.category,
      dateTime: updates.dateTime ?? existing.dateTime,
      ticketPrice: updates.ticketPrice ?? existing.ticketPrice,
      seatsAvailable: updates.seatsAvailable ?? existing.seatsAvailable
    };

    const stmt = this.db.prepare(`
      UPDATE events
      SET event_code = ?, name = ?, venue = ?, category = ?, date_time = ?,
          ticket_price = ?, seats_available = ?, updated_at = ?
      WHERE id = ?
    `);

    stmt.run(
      next.eventCode,
      next.name,
      next.venue,
      next.category,
      next.dateTime,
      next.ticketPrice,
      next.seatsAvailable,
      now,
      id
    );

    return this.findById(id);
  }

  delete(id: number): boolean {
    const stmt = this.db.prepare('DELETE FROM events WHERE id = ?');
    const result = stmt.run(id);
    return Number(result.changes) > 0;
  }

  adjustSeats(id: number, delta: number): EventRecord | null {
    const now = new Date().toISOString();
    const stmt = this.db.prepare(`
      UPDATE events
      SET seats_available = seats_available + ?, updated_at = ?
      WHERE id = ? AND (seats_available + ?) >= 0
    `);
    const result = stmt.run(delta, now, id, delta);
    if (Number(result.changes) === 0) {
      return null;
    }
    return this.findById(id);
  }

  private mapRow(row: EventRow): EventRecord {
    return {
      id: row.id,
      eventCode: row.event_code,
      name: row.name,
      venue: row.venue,
      category: row.category,
      dateTime: row.date_time,
      ticketPrice: row.ticket_price,
      seatsAvailable: row.seats_available,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }
}
