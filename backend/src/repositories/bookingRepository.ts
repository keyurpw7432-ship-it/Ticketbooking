import { DatabaseSync } from 'node:sqlite';
import { BookingRecord, BookingStatus, BookingWithEvent } from '../types';

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: BookingStatus;
}

interface BookingWithEventRow extends BookingRow {
  event_code: string;
  event_name: string;
  venue: string;
  category: string;
  event_date_time: string;
  ticket_price: number;
}

/**
 * Encapsulates SQLite persistence operations for ticket bookings.
 */
export class BookingRepository {
  constructor(private readonly db: DatabaseSync) {}

  findById(id: number): BookingRecord | null {
    const stmt = this.db.prepare('SELECT * FROM bookings WHERE id = ?');
    const row = stmt.get(id) as BookingRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  findByUserIdWithEvent(userId: number): BookingWithEvent[] {
    const stmt = this.db.prepare(`
      SELECT
        b.id,
        b.user_id,
        b.event_id,
        b.tickets,
        b.total_price,
        b.booked_at,
        b.status,
        e.event_code,
        e.name AS event_name,
        e.venue,
        e.category,
        e.date_time AS event_date_time,
        e.ticket_price
      FROM bookings b
      INNER JOIN events e ON e.id = b.event_id
      WHERE b.user_id = ?
      ORDER BY b.booked_at DESC, b.id DESC
    `);

    const rows = stmt.all(userId) as unknown as BookingWithEventRow[];
    return rows.map((row) => ({
      ...this.mapRow(row),
      eventCode: row.event_code,
      eventName: row.event_name,
      venue: row.venue,
      category: row.category,
      eventDateTime: row.event_date_time,
      ticketPrice: row.ticket_price
    }));
  }

  create(params: {
    userId: number;
    eventId: number;
    tickets: number;
    totalPrice: number;
  }): BookingRecord {
    const bookedAt = new Date().toISOString();
    const stmt = this.db.prepare(`
      INSERT INTO bookings (user_id, event_id, tickets, total_price, booked_at, status)
      VALUES (?, ?, ?, ?, ?, 'confirmed')
    `);
    const result = stmt.run(
      params.userId,
      params.eventId,
      params.tickets,
      params.totalPrice,
      bookedAt
    );

    return this.findById(Number(result.lastInsertRowid))!;
  }

  markCancelled(id: number): boolean {
    const stmt = this.db.prepare(`
      UPDATE bookings
      SET status = 'cancelled'
      WHERE id = ? AND status = 'confirmed'
    `);
    const result = stmt.run(id);
    return Number(result.changes) > 0;
  }

  private mapRow(row: BookingRow): BookingRecord {
    return {
      id: row.id,
      userId: row.user_id,
      eventId: row.event_id,
      tickets: row.tickets,
      totalPrice: row.total_price,
      bookedAt: row.booked_at,
      status: row.status
    };
  }
}
