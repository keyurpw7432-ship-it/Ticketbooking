import { DatabaseSync } from 'node:sqlite';
import { runInTransaction } from '../db/database';
import {
  ForbiddenError,
  NotFoundError,
  ValidationError
} from '../middleware/errorHandler';
import { BookingRepository } from '../repositories/bookingRepository';
import { EventRepository } from '../repositories/eventRepository';
import { BookingRecord, BookingWithEvent, EventRecord } from '../types';

/**
 * Handles atomic ticket booking, seat additions, booking lookups, and cancellations.
 */
export class BookingService {
  constructor(
    private readonly db: DatabaseSync,
    private readonly bookingRepository: BookingRepository,
    private readonly eventRepository: EventRepository
  ) {}

  bookTickets(params: {
    userId: number;
    eventId: number;
    rawTickets: unknown;
  }): { booking: BookingRecord; event: EventRecord } {
    const tickets = this.parsePositiveWholeNumber(params.rawTickets, 'tickets');

    return runInTransaction(this.db, () => {
      const event = this.eventRepository.findById(params.eventId);
      if (!event) {
        throw new NotFoundError('Event not found');
      }

      if (new Date(event.dateTime).getTime() <= Date.now()) {
        throw new ValidationError('Cannot book tickets for a past or already started event');
      }

      if (tickets > event.seatsAvailable) {
        throw new ValidationError(
          `Only ${event.seatsAvailable} seat(s) available for this event`
        );
      }

      const updatedEvent = this.eventRepository.adjustSeats(event.id, -tickets);
      if (!updatedEvent) {
        throw new ValidationError('Insufficient seats available');
      }

      const totalPrice = Math.round(event.ticketPrice * tickets * 100) / 100;
      const booking = this.bookingRepository.create({
        userId: params.userId,
        eventId: event.id,
        tickets,
        totalPrice
      });

      return { booking, event: updatedEvent };
    });
  }

  addSeats(params: { eventId: number; rawSeats: unknown }): EventRecord {
    const seats = this.parsePositiveWholeNumber(params.rawSeats, 'seats');

    const existing = this.eventRepository.findById(params.eventId);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    const updated = this.eventRepository.adjustSeats(params.eventId, seats);
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return updated;
  }

  getUserBookings(userId: number): BookingWithEvent[] {
    return this.bookingRepository.findByUserIdWithEvent(userId);
  }

  cancelBooking(params: {
    bookingId: number;
    userId: number;
  }): { booking: BookingRecord; seatsAvailable: number } {
    return runInTransaction(this.db, () => {
      const booking = this.bookingRepository.findById(params.bookingId);
      if (!booking) {
        throw new NotFoundError('Booking not found');
      }

      if (booking.userId !== params.userId) {
        throw new ForbiddenError('You can only cancel your own bookings');
      }

      if (booking.status === 'cancelled') {
        throw new ValidationError('This booking has already been cancelled');
      }

      const event = this.eventRepository.findById(booking.eventId);
      if (!event) {
        throw new NotFoundError('Associated event not found');
      }

      if (new Date(event.dateTime).getTime() <= Date.now()) {
        throw new ValidationError('Cannot cancel a booking after the event has started');
      }

      const marked = this.bookingRepository.markCancelled(booking.id);
      if (!marked) {
        throw new ValidationError('This booking has already been cancelled');
      }

      const updatedEvent = this.eventRepository.adjustSeats(event.id, booking.tickets);
      if (!updatedEvent) {
        throw new NotFoundError('Associated event not found');
      }

      const updatedBooking = this.bookingRepository.findById(booking.id)!;
      return {
        booking: updatedBooking,
        seatsAvailable: updatedEvent.seatsAvailable
      };
    });
  }

  private parsePositiveWholeNumber(value: unknown, field: string): number {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
      throw new ValidationError(`${field} must be a whole number of at least 1`);
    }
    return value;
  }
}
