# Beacon — Emergency SOS and Contact Alert Simulator

Beacon is a web-based emergency assistance simulator built with **Next.js (TypeScript)**, **Spring Boot 3 (Java 21)**, **plain JDBC**, and **MySQL 8**.

> **Simulation Only:** All SOS alerts in Beacon are **simulated**. No real SMS messages, phone calls, or emails are sent. Do not rely on this application in a real emergency.

## Tech Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, TanStack Query, React Hook Form + Zod, `next-themes`, `sonner`, Recharts, `lucide-react`
- **Backend:** Java 21, Spring Boot 3 (thin REST layer), plain JDBC (`PreparedStatement` + `try-with-resources`), BCrypt (`spring-security-crypto`), `springdoc-openapi` (Swagger UI)
- **Database:** MySQL 8 (InnoDB, `utf8mb4`)

## Project Structure

```text
beacon/
  backend/      Spring Boot 3 REST API (port 8080)
  frontend/     Next.js web app (port 3000)
  database/     MySQL schema.sql and seed.sql
  docs/         Project specs and architecture diagrams (docs/diagrams.md)
```

## Getting Started

### 1. Database Setup (MySQL 8)

**Fresh installation:** create the `beacon` schema and load the demo seed data on your local MySQL 8 server:

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

**Upgrading an existing V1 database (run once):** apply the V2 migration (`audit_log`, CHECK constraints, and duplicate-check index) before restarting the backend:

```bash
mysql -u root -p < database/upgrade_v2.sql
```

### 2. Backend Setup (`backend/`)

Copy `backend/.env.example` to `backend/.env` or set `DB_PASSWORD` (and optionally `DB_URL`, `DB_USER`) in your environment, then start the API:

**Windows PowerShell:**

```powershell
cd backend
$env:DB_PASSWORD="your_mysql_password"
.\mvnw.cmd spring-boot:run
```

**macOS / Linux:**

```bash
cd backend
DB_PASSWORD="your_mysql_password" ./mvnw spring-boot:run
```

- Health check: `http://localhost:8080/api/health`
- Swagger UI: `http://localhost:8080/swagger-ui.html`

### 3. Frontend Setup (`frontend/`)

Copy `frontend/.env.example` to `frontend/.env.local`, install dependencies, and start the dev server:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` in your browser. Requests to `/api/*` are proxied to `http://localhost:8080/api/*`.

## Demo Account

Seeded by `database/seed.sql` with sample contacts and alerts:

- **Email:** `demo@beacon.local`
- **Password:** `Demo1234`

## Running Automated Tests

**Backend (JUnit 5 + Mockito):**

```powershell
cd backend
.\mvnw.cmd test
```

**Frontend (Node.js built-in test runner for Zod schemas & SOS templates):**

```powershell
cd frontend
npm test
```

Additional frontend checks:

```powershell
cd frontend
npx tsc --noEmit
npm run lint
npm run build
```

## API Endpoint Overview

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Health check |
| `POST` | `/api/auth/register` | Public | Create a new user account |
| `POST` | `/api/auth/login` | Public | Log in and start an `HttpOnly` session |
| `POST` | `/api/auth/logout` | Session | Invalidate current session |
| `GET` | `/api/auth/me` | Session | Get current logged-in user |
| `GET` | `/api/contacts` | Session | List user's contacts (optional `?search=` filter) |
| `POST` | `/api/contacts` | Session | Add emergency contact (max 10, unique phone) |
| `PUT` | `/api/contacts/{id}` | Session | Update an emergency contact |
| `DELETE` | `/api/contacts/{id}` | Session | Delete an emergency contact |
| `GET` | `/api/alerts` | Session | List alerts with `category`, `status`, `search`, `sort`, `page`, `size` |
| `GET` | `/api/alerts/attention` | Session | List open `SENT` alerts prioritized by urgency and wait time (`?limit=5`) |
| `GET` | `/api/alerts/export` | Session | Export filtered alerts as CSV (UTF-8 BOM, CSV-injection safe) |
| `POST` | `/api/alerts` | Session | Create & dispatch simulated SOS (2m duplicate check, JDBC tx) |
| `GET` | `/api/alerts/{id}` | Session | Get alert details, notified recipients, and audit activity timeline |
| `PATCH` | `/api/alerts/{id}/status` | Session | Mark a `SENT` alert as `RESOLVED` or `CANCELLED` |
| `GET` | `/api/stats/summary` | Session | Dashboard counts, category/status breakdowns, and 30-day trend (`?tz=` IANA zone) |

Interactive API documentation is available at `http://localhost:8080/swagger-ui.html` when the backend is running.

## V2 Upgrades

- **Needs Attention Queue:** Dashboard card powered by a Java `PriorityQueue` showing open `SENT` alerts by urgency (`P1`–`P4`) and wait duration.
- **Audit Activity Timeline:** `audit_log` table populated via a custom Observer pattern (`AlertEventPublisher`), displayed on each alert detail page.
- **Filtered CSV Export:** One-click CSV export on Alert History using a bulk SQL `IN (?, ...)` query, UTF-8 BOM, and formula-injection escaping.
- **Time-Zone Aware Stats & LRU Cache:** Dashboard stats honor the caller's IANA time zone (`?tz=`) and cache results in a thread-safe 60s-TTL `LruCache`.
- **Keyboard Accessibility & Hardening:** Custom `useFocusTrap` hook on modals and SOS countdown, idempotent `/api/auth/logout` (`204`), and structured `400 VALIDATION_FAILED` responses for bad enums/queries/JSON.

## Screenshots

| View | Dark Theme | Light Theme |
|---|---|---|
| **Dashboard** | ![Dashboard Dark](docs/screenshots/dashboard-dark-1440.png) | ![Dashboard Light](docs/screenshots/dashboard-light-1440.png) |
| **Send SOS (Category & Countdown)** | ![SOS Step 1](docs/screenshots/sos-step1-dark-1440.png) | ![SOS Countdown](docs/screenshots/sos-countdown-dark-1440.png) |
| **Contacts** | ![Contacts Dark](docs/screenshots/contacts-dark-1440.png) | ![Contacts Light](docs/screenshots/contacts-light-1440.png) |
| **History & Alert Details** | ![History Dark](docs/screenshots/history-dark-1440.png) | ![Alert Details Dark](docs/screenshots/alert-detail-dark-1440.png) |

Mobile (`390px`) captures (`*-390.png`) are also saved under [`docs/screenshots/`](docs/screenshots/).

## Architecture & Flow Diagrams

See [docs/diagrams.md](docs/diagrams.md) for the **Class Diagram**, **ER Diagram**, and **SOS Dispatch Flow Diagram**. See [docs/specs/07-v2-upgrade.md](docs/specs/07-v2-upgrade.md) for full V2 upgrade notes. See [docs/ui-redesign-plan.md](docs/ui-redesign-plan.md) and [docs/specs/04-ui-ux-design.md](docs/specs/04-ui-ux-design.md) for the UI design system.
