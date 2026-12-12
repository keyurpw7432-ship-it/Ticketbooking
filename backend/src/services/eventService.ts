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
import {
  parseNonNegativeInteger,
  parseNonNegativeNumber,
  parseValidDateIso,
  requireNonEmptyString
} from '../utils/validators';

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
      filters.startDate = parseValidDateIso(query.startDate, 'startDate');
    }
    if (typeof query.endDate === 'string' && query.endDate.trim()) {
      filters.endDate = parseValidDateIso(query.endDate, 'endDate');
    }
    if (query.minPrice !== undefined && query.minPrice !== '') {
      filters.minPrice = parseNonNegativeNumber(query.minPrice, 'minPrice');
    }
    if (query.maxPrice !== undefined && query.maxPrice !== '') {
      filters.maxPrice = parseNonNegativeNumber(query.maxPrice, 'maxPrice');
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
    const eventCode = requireNonEmptyString(raw.eventCode, 'eventCode');
    const name = requireNonEmptyString(raw.name, 'name');
    const venue = requireNonEmptyString(raw.venue, 'venue');
    const category = requireNonEmptyString(raw.category, 'category').toLowerCase();
    const dateTime = parseValidDateIso(raw.dateTime, 'dateTime');
    const ticketPrice = parseNonNegativeNumber(raw.ticketPrice, 'ticketPrice');
    const seatsAvailable = parseNonNegativeInteger(raw.seatsAvailable, 'seatsAvailable');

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
      updates.eventCode = requireNonEmptyString(raw.eventCode, 'eventCode');
    }
    if (raw.name !== undefined) {
      updates.name = requireNonEmptyString(raw.name, 'name');
    }
    if (raw.venue !== undefined) {
      updates.venue = requireNonEmptyString(raw.venue, 'venue');
    }
    if (raw.category !== undefined) {
      updates.category = requireNonEmptyString(raw.category, 'category').toLowerCase();
    }
    if (raw.dateTime !== undefined) {
      updates.dateTime = parseValidDateIso(raw.dateTime, 'dateTime');
    }
    if (raw.ticketPrice !== undefined) {
      updates.ticketPrice = parseNonNegativeNumber(raw.ticketPrice, 'ticketPrice');
    }
    if (raw.seatsAvailable !== undefined) {
      updates.seatsAvailable = parseNonNegativeInteger(raw.seatsAvailable, 'seatsAvailable');
    }

    if (Object.keys(updates).length === 0) {
      throw new ValidationError('At least one field must be provided for update');
    }

    return updates;
  }
}
