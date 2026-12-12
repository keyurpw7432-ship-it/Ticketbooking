# EventPulse — Event Ticket Booking System

A full-stack **Event Ticket Booking System** built with **Node.js, TypeScript, Express, SQLite (`node:sqlite`), React, and Tailwind CSS**, following strict **Test-Driven Development (Red-Green-Refactor)**, SOLID architecture, and atomic database transactions.

---

## Architecture & Features

### Backend (`backend/`)
- **Runtime & Framework:** Node.js + TypeScript + Express 5
- **Database:** Persistent file-backed SQLite (`node:sqlite` with WAL mode & foreign-key enforcement)
- **Authentication & RBAC:** `bcryptjs` password hashing + JWT Bearer token authentication (`user` and `admin` roles)
- **Layered Architecture:**
  - `src/repositories/` — SQLite data access (`UserRepository`, `EventRepository`, `BookingRepository`)
  - `src/services/` — Business rules & transactional workflows (`AuthService`, `EventService`, `BookingService`)
  - `src/routes/` — Express routers (`/api/auth`, `/api/events`, `/api/bookings`)
  - `src/middleware/` — JWT verification, admin guard, centralized `AppError` handler
  - `src/utils/` — Shared input & parameter validators

### API Endpoints
- **Auth:**
  - `POST /api/auth/register` — Register a standard user account
  - `POST /api/auth/login` — Authenticate and receive JWT
- **Events (Protected):**
  - `GET /api/events` — List all upcoming events (sorted chronologically)
  - `GET /api/events/search` — Search by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`
  - `POST /api/events` — Create event *(Admin only, enforces unique `eventCode`)*
  - `PUT /api/events/:id` — Update event *(Admin only, enforces unique `eventCode`)*
  - `DELETE /api/events/:id` — Delete event *(Admin only)*
- **Bookings & Seats (Protected):**
  - `POST /api/events/:id/book` — Book tickets (`{ "tickets": 2 }`), atomically decrementing `seatsAvailable` and snapshotting `totalPrice`
  - `POST /api/events/:id/add-seats` — Add seats (`{ "seats": 50 }`) *(Admin only)*
  - `GET /api/bookings/me` — View logged-in user's bookings
  - `POST /api/bookings/:id/cancel` — Cancel booking *(owner only, before event start, single cancellation)*

### Frontend (`frontend/`)
- **Stack:** React 19 + TypeScript + Vite + Tailwind CSS v4 + Lucide Icons
- **Features:**
  - Sign In & Registration forms
  - Upcoming Events dashboard with multi-field search & advanced date/price filters
  - Booking modal with live total price calculation; **Book** button automatically disabled when sold out or started
  - **My Bookings** view with **Cancel** button on eligible confirmed upcoming bookings
  - **Admin Panel** for creating, editing, deleting events, and adding seats

---

## Local Setup & Running Instructions

### Prerequisites
- Node.js **v22.13+** (tested on **v26.13.0**)
- npm

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
npm run dev
```
The API starts on `http://localhost:5000` and automatically initializes the SQLite database (`./data/ticket_booking.sqlite`), seeds a default Admin account, and populates 4 sample upcoming events if the database is empty.

**Default Admin Demo Credentials:**
- **Email:** `admin@ticketbook.com`
- **Password:** `Admin@123`

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser. Vite proxies `/api/*` requests to `http://localhost:5000`.

### 3. Running Tests & Coverage
```bash
# Backend tests + coverage
cd backend
npm test
npm run test:coverage

# Frontend UI tests + production build
cd frontend
npm test
npm run build
```

---

## Screenshots

### Login & Registration
![Login Page](./screenshot/login.png)
![Register Page](./screenshot/registerpage.png)

### Events Dashboard & Booking Flow
![Events Dashboard](./screenshot/eventdashboard.png)
![Booking Modal](./screenshot/bookingmodal.png)

### My Bookings & Admin Panel
![My Bookings](./screenshot/my%20booking.png)
![Admin Panel](./screenshot/admin%20panel.png)
---

## Test Report

See [TEST_REPORT.md](./TEST_REPORT.md) for the complete test suite summary and coverage metrics.

---

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini)** — Used as an AI pair-programming assistant throughout the project lifecycle.

### How AI Was Used
1. **Architecture & Planning:** Brainstormed the layered Express + SQLite repository/service structure, transaction boundaries for atomic seat reservations, and TDD Red-Green-Refactor commit breakdown.
2. **Test-Driven Development (TDD):** Co-authored failing Supertest + Vitest integration tests first (Auth, Events CRUD/Search, Bookings/Cancellations, Edge Cases) before writing implementation code.
3. **Implementation & Refactoring:** Generated boilerplate for Express routers, SQLite queries (`node:sqlite`), React + Tailwind UI components, and extracted shared validation helpers during refactoring.
4. **Verification:** Diagnosed TypeScript `tsconfig.json` `vite/client` type configuration and React Testing Library `waitFor` async state updates.

### Reflection on AI Impact
Using AI accelerated repetitive boilerplate (DTO interfaces, Tailwind layouts, test fixtures) while letting me focus on enforcing strict business rules (atomic seat updates, price snapshotting, owner-only pre-event cancellations, and unique event codes). Every AI-generated test and implementation block was verified directly against live Vitest runs, coverage reports, and end-to-end API smoke tests.
