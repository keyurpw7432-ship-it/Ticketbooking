import { ValidationError } from '../middleware/errorHandler';

/**
 * Parses and validates a positive integer route parameter.
 */
export function parsePositiveIntId(raw: string, label = 'ID'): number {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) {
    throw new ValidationError(`Invalid ${label}`);
  }
  return num;
}

/**
 * Validates that a value is a non-empty trimmed string.
 */
export function requireNonEmptyString(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new ValidationError(`${field} is required`);
  }
  return value.trim();
}

/**
 * Parses and normalizes a date/time string into an ISO-8601 timestamp.
 */
export function parseValidDateIso(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new ValidationError(`${field} must be a valid date/time string`);
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new ValidationError(`${field} must be a valid date/time`);
  }
  return parsed.toISOString();
}

/**
 * Validates that a value (number or numeric string) is finite and >= 0.
 */
export function parseNonNegativeNumber(value: unknown, field: string): number {
  const num = typeof value === 'string' ? Number(value) : value;
  if (typeof num !== 'number' || Number.isNaN(num) || !Number.isFinite(num) || num < 0) {
    throw new ValidationError(`${field} must be a non-negative number`);
  }
  return num;
}

/**
 * Validates that a value (number or numeric string) is a whole integer >= 0.
 */
export function parseNonNegativeInteger(value: unknown, field: string): number {
  const num = typeof value === 'string' ? Number(value) : value;
  if (typeof num !== 'number' || !Number.isInteger(num) || num < 0) {
    throw new ValidationError(`${field} must be a non-negative whole number`);
  }
  return num;
}

/**
 * Validates that a JSON numeric value is a whole integer >= 1.
 */
export function parsePositiveWholeNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new ValidationError(`${field} must be a whole number of at least 1`);
  }
  return value;
}
