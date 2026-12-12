# Test Report — Event Ticket Booking System

## Summary

| Suite | Framework | Files | Tests Passed | Status |
| --- | --- | --- | --- | --- |
| Backend API & Business Rules | Vitest + Supertest | 4 | 27 / 27 | Passed |
| Frontend UI Components | Vitest + React Testing Library | 1 | 4 / 4 | Passed |
| **Total** | | **5** | **31 / 31** | **All Passing** |

---

## Backend Test Suites (`backend/tests/`)

1. **`tests/auth.test.ts` (7 tests)**
   - Registers new user with bcrypt-hashed password (never exposed) and returns JWT
   - Prevents privilege escalation (`role: 'admin'` ignored on public registration)
   - Rejects duplicate email registration (`409 Conflict`)
   - Rejects invalid email, short password, and blank name (`400 Bad Request`)
   - Authenticates valid user credentials (case-insensitive email) and returns JWT
   - Rejects invalid password / unknown user (`401 Unauthorized`)
   - Rejects empty login payloads (`400 Bad Request`)

2. **`tests/events.test.ts` (8 tests)**
   - Rejects unauthenticated requests to protected event endpoints (`401`)
   - Forbids non-admin users from creating, updating, or deleting events (`403`)
   - Allows admin to create events and enforces case-insensitive unique `eventCode` (`409`)
   - Rejects invalid payloads (fractional seats, negative prices) (`400`)
   - Lists only upcoming events sorted chronologically (`GET /api/events`)
   - Searches events by `name`, `venue`, `category`, date range, and price range (`GET /api/events/search`)
   - Updates event details while preserving uniqueness check against other events (`PUT /api/events/:id`)
   - Deletes events and returns `404` when missing (`DELETE /api/events/:id`)

3. **`tests/bookings.test.ts` (8 tests)**
   - Books valid tickets, calculates `totalPrice` snapshot, and decrements `seatsAvailable`
   - Rejects non-whole, zero, negative, or excessive ticket counts without changing `seatsAvailable`
   - Rejects booking past events (`400`)
   - Returns `404` for missing events and `401` when unauthenticated
   - Allows admin to add seats (`POST /api/events/:id/add-seats`) and forbids non-admin users (`403`)
   - Lists only the logged-in user's bookings with event metadata (`GET /api/bookings/me`)
   - Allows booking owner to cancel before event start, restores seats, blocks other users/admins (`403`), and prevents double cancellation (`400`)
   - Rejects cancelling a booking once the event has started (`400`)

4. **`tests/edgeCases.test.ts` (4 tests)**
   - Verifies `GET /api/health`
   - Rejects malformed/tampered Bearer tokens (`401`)
   - Rejects invalid non-integer route IDs and invalid search query parameters (`400`)
   - Restricts `?includePast=true` visibility to admin users only

### Backend Coverage (`npm run test:coverage` via `@vitest/coverage-v8`)
- **All files:** `90.44%` Statements | `84.27%` Branches | `97.14%` Functions | `90.44%` Lines
- `src/app.ts`: `100%`
- `src/db/database.ts`: `100%`
- `src/repositories/`: `95.78%`
- `src/routes/`: `97.01%`
- `src/services/`: `89.67%`
- `src/utils/validators.ts`: `90.90%`

---

## Frontend Test Suite (`frontend/src/components/__tests__/ui.test.tsx`)

- Disables `Book` button when event is sold out (`seatsAvailable === 0`) or already started
- Computes live total price inside `BookingModal` and submits ticket count
- Renders `Cancel` button only on confirmed upcoming bookings in `MyBookingsView`
- Renders `Admin Panel` navigation tab exclusively for `admin` users
