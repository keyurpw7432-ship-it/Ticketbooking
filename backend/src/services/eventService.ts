import {
  ConflictError,
  NotFoundError,
  ValidationError
} from '../middleware/errorHandler';
import { EventRepository } from '../repositories/eventRepository';
import {
  CreateEventInput,
  EventRecord,
  EventSearchFilters,
  UpdateEventInput,
  UserRole
} from '../types';

/**
 * Parses and validates positive integer route IDs.
 */
export function parsePositiveIntId(raw: string, label = 'ID'): number {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) {
    throw new ValidationError(`Invalid ${label}`);
  }
  return num;
}

/**
 * Handles event lifecycle, search filtering, and domain validation rules.
 */
export class EventService {
  constructor(private readonly eventRepository: EventRepository) {}

  listEvents(options: { includePast?: boolean; role?: UserRole } = {}): EventRecord[] {
    if (options.includePast && options.role === 'admin') {
      return this.eventRepository.listAll();
    }
    return this.eventRepository.listUpcoming(new Date().toISOString());
  }

  searchEvents(query: Record<string, unknown>, role?: UserRole): EventRecord[] {
    const filters: EventSearchFilters = {};

    if (typeof query.name === 'string' && query.name.trim()) {
      filters.name = query.name.trim();
    }
    if (typeof query.venue === 'string' && query.venue.trim()) {
      filters.venue = query.venue.trim();
    }
    if (typeof query.category === 'string' && query.category.trim()) {
      filters.category = query.category.trim();
    }
    if (typeof query.startDate === 'string' && query.startDate.trim()) {
      filters.startDate = this.parseValidDateIso(query.startDate, 'startDate');
    }
    if (typeof query.endDate === 'string' && query.endDate.trim()) {
      filters.endDate = this.parseValidDateIso(query.endDate, 'endDate');
    }
    if (query.minPrice !== undefined && query.minPrice !== '') {
      filters.minPrice = this.parseNonNegativeNumber(query.minPrice, 'minPrice');
    }
    if (query.maxPrice !== undefined && query.maxPrice !== '') {
      filters.maxPrice = this.parseNonNegativeNumber(query.maxPrice, 'maxPrice');
    }
    if (query.includePast === 'true' && role === 'admin') {
      filters.includePast = true;
    }

    return this.eventRepository.search(filters, new Date().toISOString());
  }

  createEvent(rawInput: Record<string, unknown>): EventRecord {
    const input = this.validateCreateInput(rawInput);

    const existing = this.eventRepository.findByEventCodeCaseInsensitive(input.eventCode);
    if (existing) {
      throw new ConflictError(`Event code '${input.eventCode}' already exists`);
    }

    return this.eventRepository.create(input);
  }

  updateEvent(id: number, rawInput: Record<string, unknown>): EventRecord {
    const existing = this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    const updates = this.validateUpdateInput(rawInput);

    if (updates.eventCode !== undefined) {
      const codeOwner = this.eventRepository.findByEventCodeCaseInsensitive(updates.eventCode);
      if (codeOwner && codeOwner.id !== id) {
        throw new ConflictError(`Event code '${updates.eventCode}' already exists`);
      }
    }

    const updated = this.eventRepository.update(id, updates);
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return updated;
  }

  deleteEvent(id: number): void {
    const deleted = this.eventRepository.delete(id);
    if (!deleted) {
      throw new NotFoundError('Event not found');
    }
  }

  private validateCreateInput(raw: Record<string, unknown>): CreateEventInput {
    const eventCode = this.requireNonEmptyString(raw.eventCode, 'eventCode');
    const name = this.requireNonEmptyString(raw.name, 'name');
    const venue = this.requireNonEmptyString(raw.venue, 'venue');
    const category = this.requireNonEmptyString(raw.category, 'category').toLowerCase();
    const dateTime = this.parseValidDateIso(raw.dateTime, 'dateTime');
    const ticketPrice = this.parseNonNegativeNumber(raw.ticketPrice, 'ticketPrice');
    const seatsAvailable = this.parseNonNegativeInteger(raw.seatsAvailable, 'seatsAvailable');

    return {
      eventCode,
      name,
      venue,
      category,
      dateTime,
      ticketPrice,
      seatsAvailable
    };
  }

  private validateUpdateInput(raw: Record<string, unknown>): UpdateEventInput {
    const updates: UpdateEventInput = {};

    if (raw.eventCode !== undefined) {
      updates.eventCode = this.requireNonEmptyString(raw.eventCode, 'eventCode');
    }
    if (raw.name !== undefined) {
      updates.name = this.requireNonEmptyString(raw.name, 'name');
    }
    if (raw.venue !== undefined) {
      updates.venue = this.requireNonEmptyString(raw.venue, 'venue');
    }
    if (raw.category !== undefined) {
      updates.category = this.requireNonEmptyString(raw.category, 'category').toLowerCase();
    }
    if (raw.dateTime !== undefined) {
      updates.dateTime = this.parseValidDateIso(raw.dateTime, 'dateTime');
    }
    if (raw.ticketPrice !== undefined) {
      updates.ticketPrice = this.parseNonNegativeNumber(raw.ticketPrice, 'ticketPrice');
    }
    if (raw.seatsAvailable !== undefined) {
      updates.seatsAvailable = this.parseNonNegativeInteger(raw.seatsAvailable, 'seatsAvailable');
    }

    if (Object.keys(updates).length === 0) {
      throw new ValidationError('At least one field must be provided for update');
    }

    return updates;
  }

  private requireNonEmptyString(value: unknown, field: string): string {
    if (typeof value !== 'string' || !value.trim()) {
      throw new ValidationError(`${field} is required`);
    }
    return value.trim();
  }

  private parseValidDateIso(value: unknown, field: string): string {
    if (typeof value !== 'string' || !value.trim()) {
      throw new ValidationError(`${field} must be a valid date/time string`);
    }
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      throw new ValidationError(`${field} must be a valid date/time`);
    }
    return parsed.toISOString();
  }

  private parseNonNegativeNumber(value: unknown, field: string): number {
    const num = typeof value === 'string' ? Number(value) : value;
    if (typeof num !== 'number' || Number.isNaN(num) || !Number.isFinite(num) || num < 0) {
      throw new ValidationError(`${field} must be a non-negative number`);
    }
    return num;
  }

  private parseNonNegativeInteger(value: unknown, field: string): number {
    const num = typeof value === 'string' ? Number(value) : value;
    if (typeof num !== 'number' || !Number.isInteger(num) || num < 0) {
      throw new ValidationError(`${field} must be a non-negative whole number`);
    }
    return num;
  }
}
