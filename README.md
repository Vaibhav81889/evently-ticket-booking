# Evently — Full-Stack Event Discovery & Ticket Booking Platform

**Live Application:** [https://evently-live.vercel.app/](https://evently-live.vercel.app/)  
**Repository:** [https://github.com/Vaibhav81889/evently-ticket-booking](https://github.com/Vaibhav81889/evently-ticket-booking)

Evently is a full-stack event discovery, seat reservation, and digital ticketing platform built with **FastAPI**, **PostgreSQL**, and **React (Vite + Tailwind CSS)**. Visitors can browse curated concerts, sports, conferences, and theatre events on a dark-mode Explore landing page, log in via modal authentication or one-click Demo Access, explore geocoded venues on an interactive OpenStreetMap view, reserve tickets with concurrency-safe seat locking, and download PDF e-tickets embedded with scannable QR codes.

---

## Key Features

- **Public Explore Landing Page (`/`)**: Full-bleed dark-purple hero showcase, category browsing tiles, curated event rails, and one-click **Demo Login** access.
- **Modal Authentication & Role-Based Access**: Centered Sign-In / Create Account modal dialog with password visibility toggle, JWT authentication, and protected user and admin routes.
- **Personalized Discover Dashboard (`/events`)**: Live user activity counters (`My Bookings`, `Favorites`, `Upcoming`), multi-criteria search/category/price filtering, wishlist saving, and a **Grid / OpenStreetMap (Leaflet)** view switcher plotting event venues.
- **Concurrency-Safe Ticket Booking & PDF QR Passes (`/bookings`)**: Transactional row-level database locking (`SELECT ... FOR UPDATE`) to prevent overselling, booking cancellation with automatic seat restoration, and client-side **PDF E-Ticket generation (`jsPDF` + `qrcode`)** with scannable entry QR codes.
- **Admin Management Portal (`/admin`)**: Event creation, editing, deletion, seat capacity tracking, and platform-wide booking and revenue analytics in `₹`.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite, Tailwind CSS, React Router, Leaflet (OpenStreetMap), `jsPDF`, `qrcode` |
| **Backend** | Python 3.12, FastAPI, SQLAlchemy, Pydantic, JWT (`python-jose`), `passlib` (bcrypt) |
| **Database** | PostgreSQL (production) & SQLite (isolated test suite) |
| **Testing** | `pytest` (87 backend tests) & `vitest` + React Testing Library (21 frontend tests) |
| **Deployment** | Vercel (Frontend) & Render (Backend API) |

---

## Screenshots

| Explore Landing Page | Sign-In & Register Modal |
| :---: | :---: |
| ![Explore Page](screenshots/explore.png) | ![Sign-In Modal](screenshots/signin-modal.png) |

| Discover & OpenStreetMap View | My Bookings & PDF QR Pass |
| :---: | :---: |
| ![Discover Page](screenshots/discover-booking.png) | ![My Bookings](screenshots/my-bookings-qr.png) |

| Admin Dashboard | Automated Test Suite (108 Passing) |
| :---: | :---: |
| ![Admin Dashboard](screenshots/admin-dashboard.png) | ![Tests Passing](screenshots/tests-passing.png) |

---

## Local Setup & Installation

### 1. Backend (FastAPI)

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The API runs at `http://localhost:8000` with interactive OpenAPI docs at `http://localhost:8000/docs`.

### 2. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

The frontend runs at `http://localhost:5173`. Create `frontend/.env` with `VITE_API_URL=http://localhost:8000` when connecting to your local backend.

---

## Automated Testing

Evently includes **117 automated tests** covering authentication, role-based authorization, event CRUD, concurrent booking race conditions, seat restoration on cancellation, and frontend user flows:

- **Backend (`pytest`)**: `91 passed`
  ```bash
  cd backend
  pytest -v
  ```
- **Frontend (`vitest`)**: `26 passed`
  ```bash
  cd frontend
  npm test
  ```

---

## My AI Usage

### AI Tools Used
- **Google Antigravity**: Used as the primary AI coding agent for codebase inspection, FastAPI backend scaffolding, React + Tailwind UI implementation, Leaflet/OpenStreetMap venue mapping, PDF + QR e-ticket generation, and automated test verification.

### How AI Was Used in the Workflow
1. **Backend & Concurrency Design**: Prompted Antigravity to structure modular FastAPI routers, SQLAlchemy models, JWT dependencies, and atomic booking endpoints using `SELECT ... FOR UPDATE` row-level locking to prevent double-booking under concurrent requests.
2. **Dark-Mode UI & Map Integration**: Used Antigravity to iteratively refine the dark-purple UI across Explore, the portal-rendered Sign-In/Register modal, the personalized Discover dashboard with an interactive OpenStreetMap (`Leaflet`) view, My Bookings, and the Admin Console.
3. **Digital Ticketing & Regression Testing**: Added client-side PDF e-ticket generation (`jsPDF` + `qrcode`) and ran both the 87-test `pytest` suite and 21-test `vitest` suite after each update to verify zero regressions.
4. **Prompt Logs**: Unedited AI session transcripts from Google Antigravity are stored in [`prompts/`](./prompts), and AI-assisted commits include `Co-authored-by:` trailers.

### Reflection & Human Oversight
All generated code was inspected locally, tested across desktop and mobile viewports, and verified against edge cases including invalid credentials, unauthorized admin access, sold-out seat boundaries, and CORS configuration between Vercel and Render.
