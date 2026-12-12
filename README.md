# Evently — Full-Stack Event Ticket Booking System

Evently is a full-stack event discovery, ticket booking, and admin inventory management platform built with **Test-Driven Development (TDD)** and **Clean Architecture (SOLID)** principles.

---

## Tech Stack

- **Backend:** Python 3.11+, FastAPI (`backend/app/main.py`), SQLAlchemy 2.0, Pydantic v2, PyJWT, `bcrypt`
- **Database:** Hosted Neon PostgreSQL (`psycopg2-binary`, `pool_pre_ping=True`, `NUMERIC(10, 2)` currency, UTC `TIMESTAMPTZ` timestamps)
- **Frontend:** React 18, Vite 6, Tailwind CSS, React Router v6, Lucide React
- **Testing:** `pytest` + `httpx` + `pytest-cov` (Backend), `vitest` + `jsdom` + `@testing-library/react` (Frontend)
- **Deployment Target:** Vercel (`backend/` FastAPI serverless + `frontend/` Vite SPA with `frontend/vercel.json` fallback)

---

## Key Engineering Highlights

- **JWT Authentication & RBAC:** Stateless Bearer JWTs (`sub`, `role`, UTC `exp`) with `get_current_user` and `require_admin` FastAPI dependencies, plus an idempotent CLI admin seed script (`backend/scripts/seed_admin.py`).
- **Concurrency-Safe Atomic Bookings & Cancellations:** Ticket reservations (`POST /api/events/{id}/book`), seat additions (`PATCH /api/events/{id}/seats`), and cancellations (`DELETE /api/bookings/{id}`) lock target rows with `SELECT ... FOR UPDATE` (`with_for_update()`) inside a single database transaction to prevent overselling or double-restoring seats.
- **Historical Price Snapshotting:** Each booking stores `total_price = ticket_price * tickets` at booking time, so later admin price updates never alter past receipts.
- **Strict Input Validation:** Pydantic `StrictInt` for `tickets` and `additional_seats` rejects booleans, floats, and numeric strings with `422 Unprocessable Entity`.
- **Optional Event Imagery with Fallbacks:** Events support an optional `image_url` (`VARCHAR(500)`) across API responses and forms, falling back cleanly to curated category-matched photography in the UI.

---

## Project Structure

```text
evently-ticket-booking/
├── backend/
│   ├── app/
│   │   ├── core/        # Settings, SQLAlchemy engine/session, JWT & bcrypt security
│   │   ├── models/      # User, Event, Booking SQLAlchemy 2.0 models
│   │   ├── schemas/     # Pydantic v2 request/response schemas
│   │   ├── services/    # Business logic & transactional row-locking
│   │   ├── routers/     # Thin FastAPI route handlers
│   │   └── main.py      # FastAPI `app` entrypoint & CORS configuration
│   ├── scripts/
│   │   └── seed_admin.py
│   ├── tests/           # 87 pytest integration & unit tests
│   ├── .env.example
│   ├── pyproject.toml
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── api/         # Fetch client & domain API modules
    │   ├── components/  # Navbar, Route Guards, EventCard, BookingModal, TicketCard, Modals
    │   ├── context/     # AuthContext & localStorage session persistence
    │   ├── pages/       # Login, Register, Events Discover, My Bookings, Admin Dashboard
    │   ├── utils/       # Category-aware event image helper
    │   └── __tests__/   # 21 Vitest + React Testing Library tests
    ├── .env.example
    ├── vercel.json
    └── package.json
```

---

## Local Setup (Windows PowerShell)

### 1. Backend Setup

```powershell
cd backend
Copy-Item .env.example .env
# Edit backend/.env with your Neon DATABASE_URL, TEST_DATABASE_URL, and JWT_SECRET

python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Seed an initial admin account (idempotent):

```powershell
python scripts/seed_admin.py --name "Evently Admin" --email "admin@example.com" --password "YourStrongPassword123"
```

Start the FastAPI development server:

```powershell
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend Setup

In a separate PowerShell terminal:

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

The frontend runs at `http://localhost:5173` and connects to `VITE_API_BASE_URL` (`http://localhost:8000`).

---

## API Endpoint Summary

| Group | Method & Path | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| **Health** | `GET /api/health` | Public | Service health check (`{"status": "ok"}`) |
| **Auth** | `POST /api/auth/register` | Public | Register a regular `user` account (`201 Created`) |
| **Auth** | `POST /api/auth/login` | Public | Authenticate and receive JWT + user metadata |
| **Auth** | `GET /api/auth/me` | Authenticated | Return the currently authenticated user |
| **Events** | `GET /api/events` | Authenticated | List upcoming events ordered by `date_time` |
| **Events** | `GET /api/events/search` | Authenticated | Filter by `name`, `venue`, `category`, date & price ranges |
| **Events** | `POST /api/events` | Admin | Create a new event (enforces unique `event_code`) |
| **Events** | `PUT /api/events/{event_id}` | Admin | Update an existing event |
| **Events** | `DELETE /api/events/{event_id}` | Admin | Delete an event (`204 No Content`) |
| **Events** | `PATCH /api/events/{event_id}/seats` | Admin | Atomically add seats (`{"additional_seats": N}`) |
| **Bookings** | `POST /api/events/{event_id}/book` | Authenticated | Atomically reserve tickets & snapshot `total_price` |
| **Bookings** | `GET /api/bookings/me` | Authenticated | List current user's bookings with event summary |
| **Bookings** | `DELETE /api/bookings/{booking_id}` | Owner | Cancel an upcoming confirmed booking & restore seats |
| **Admin** | `GET /api/bookings` | Admin | List all bookings with optional `event_id` & `status` filters |

---

## Running Automated Tests (108 Total)

### Backend (`pytest` — 87 tests)

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
pytest
```

### Frontend (`vitest` — 21 tests)

```powershell
cd frontend
npm test
```
