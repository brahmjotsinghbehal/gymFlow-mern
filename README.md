# GymFlow

GymFlow is a multi-tenant gym management web application built with React, Node.js, Express, MongoDB, and a companion Python Flask analytics service. It provides gym owners and front-desk staff with a fast, single workspace for managing memberships, attendance check-ins, GST billing, trainers, group classes, and retention analytics.

## The Problem It Solves

Most independent gyms still juggle spreadsheets, paper attendance registers, and disconnected billing tools. During peak morning and evening hours, front-desk staff need to check members in within seconds, spot expiring plans before revenue slips away, and issue compliant GST tax invoices without switching across five screens.

GymFlow consolidates day-to-day floor operations, member lifecycle tracking, financial ledgers, and churn forecasting into one responsive, multi-tenant web interface.

## Project Overview

GymFlow runs as a React 19 single-page application served alongside a modular Express REST API and MongoDB database. Each registered gym operates as an isolated tenant: every query and mutation is scoped by the `gymId` extracted from the authenticated user's JWT, preventing cross-tenant data access. An optional Python Flask microservice plugs into the backend to calculate hourly floor rush heatmaps and member renewal probabilities.

## Main Features

- **GymFlow Command Center:** A live operations panel at the top of the dashboard displaying an attendance turnout ring, segmented membership health breakdown (active, expiring, expired), revenue momentum, peak floor hour indicator, quick shortcuts, and a daily activity pulse strip.
- **Dashboard & Interactive Analytics:** Real-time KPI cards, interactive SVG Revenue Trajectory and 7-Day Attendance charts with hover tooltips, live activity feed with payment/check-in filtering, and 1-click renewal shortcuts for expiring memberships.
- **Members CRM & Profiles:** Searchable directory with status filters (`All`, `Active`, `Expiring Soon`, `Expired`), grouped member enrollment modal, and a 4-tab member profile (`Overview`, `Attendance`, `Payments`, `Membership History`) supporting avatar uploads via Multer.
- **Fast Attendance Desk:** Instant search autocomplete with 1-click check-in/check-out toggling, live on-floor occupancy count, and daily presence logs.
- **Plans & Subscriptions:** Create, edit, and manage membership tiers with pricing, billing durations, features, and live subscriber counts.
- **Billing & GST Receipts:** Financial ledger supporting UPI, Cash, Card, and NetBanking with filterable history and printable 18% inclusive GST tax invoices.
- **Trainers & Group Classes:** Staff roster with shift schedules and assigned trainee counts, paired with a weekly group class schedule, seat capacity bars, and seat booking/cancellation controls.
- **Executive Reports & ML Insights:** Member retention metrics, payment channel breakdown, CSV report export, 7x17 Peak Rush Hours Heatmap, and a Logistic Regression renewal forecast table.
- **Command Palette (`Ctrl + K`):** Keyboard-navigable quick search for jumping to any view or looking up members directly.
- **Settings & Role Management:** Gym profile and GSTIN configuration, expiry grace period policies, theme preferences, and team user management.

## Screenshots

### Dashboard (Dark Mode)

![GymFlow Dashboard in Dark Mode](docs/screenshots/dashboard-dark.png)

### Dashboard (Light Mode)

![GymFlow Dashboard in Light Mode](docs/screenshots/dashboard-light.png)

## Technologies Used

- **Frontend:** React 19, React Router DOM, Vite 8, custom CSS design token system (Dark and Light themes), interactive SVG charts.
- **Backend:** Node.js, Express 4, Mongoose 8, Multer 2 (multipart image uploads), `dotenv`, `cors`.
- **Database:** MongoDB (with automatic fallback to `mongodb-memory-server` when `MONGODB_URI` is not configured).
- **Authentication:** JSON Web Tokens (`jsonwebtoken`) and password hashing with `bcryptjs`.
- **ML & Analytics Service:** Python 3, Flask, `flask-cors`, NumPy, and `scikit-learn`.

## Application Architecture

```mermaid
flowchart LR
    Client["React 19 + Vite SPA\n(Dark/Light UI, Charts, Command Center)"]
    API["Express.js REST API\n(JWT Auth, Tenant Scoping, Multer Uploads)"]
    DB[("MongoDB\n(Mongoose Models & Indexes)")]
    ML["Python Flask ML Service\n(Rush Heatmap & Renewal Model)"]

    Client -->|"HTTP / JSON + Bearer JWT\n(/api/*, /uploads/*)"| API
    API -->|"Scoped by req.user.gymId"| DB
    API -->|"Internal HTTP JSON\n(ML_SERVICE_URL, 3s timeout)"| ML
```

In development, Vite proxies `/api` and `/uploads` requests from port `5173` to the Express server on port `5000`. In production, Express serves both the `/api` routes and the compiled React bundle from `frontend/dist`. If the Python ML service is unavailable, the backend degrades gracefully and all core gym management features remain operational.

## Project Folder Structure

```text
gymFlow-mern/
├── backend/
│   ├── config/             # MongoDB connection (URI + memory fallback) and seed script
│   ├── controllers/        # Domain request handlers
│   ├── middleware/         # JWT authentication, role guards, and Multer avatar uploads
│   ├── models/             # Mongoose schemas (Gym, User, Member, Plan, Subscription, Attendance, Payment, Trainer, Class)
│   ├── routes/             # Express routers mounted under /api/*
│   ├── services/           # HTTP client for the Python ML microservice
│   ├── test/               # End-to-end API verification suite (api.test.js)
│   ├── utils/              # asyncHandler wrapper
│   └── server.js           # Express application entry point
├── frontend/
│   ├── css/                # Centralized design tokens, component styles, and responsive rules
│   ├── src/
│   │   ├── components/     # CommandCenter, Charts, RushHeatmap, CommandPalette, Modal, ReceiptModal, Toast, ThemeToggle, Icons
│   │   ├── context/        # ThemeContext (Dark/Light state and localStorage persistence)
│   │   ├── views/          # Auth, Dashboard, Members, MemberProfile, Attendance, Plans, Payments, Trainers, Classes, Reports, Settings
│   │   ├── api.js          # Fetch wrapper with Bearer token injection
│   │   ├── App.jsx         # Application shell, React Router routes, and responsive navigation drawer
│   │   └── main.jsx        # React DOM entry point
│   ├── index.html          # HTML shell with pre-paint theme initialization
│   └── vite.config.mjs     # Vite build and dev proxy configuration
├── ml-service/
│   ├── app.py              # Flask HTTP server for ML endpoints
│   ├── models.py           # Peak rush heatmap aggregation and LogisticRegression renewal predictor
│   └── requirements.txt    # Python dependencies
├── docs/screenshots/       # Application screenshots
├── uploads/avatars/        # Uploaded member profile photos
└── package.json            # Dependencies and npm scripts
```

## Installation and Setup

### Prerequisites

- Node.js 18 or later and npm
- MongoDB Community Server running locally (recommended for persistent storage), or omit `MONGODB_URI` to fall back to `mongodb-memory-server`
- Python 3.10+ and `pip` (optional, for the ML analytics service)

### 1. Clone the repository and install Node dependencies

```bash
git clone https://github.com/brahmjotsinghbehal/gymFlow-mern.git
cd gymFlow-mern
npm install
```

### 2. Install Python ML dependencies (optional)

```bash
python -m venv ml-service/.venv
# Windows PowerShell
ml-service\.venv\Scripts\pip install -r ml-service/requirements.txt
# macOS / Linux
ml-service/.venv/bin/pip install -r ml-service/requirements.txt
```

## Environment Variable Configuration

Create a `.env` file in the project root (do not commit it to Git):

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/gymflow
JWT_SECRET=replace_with_a_long_random_secret_string
ML_SERVICE_URL=http://127.0.0.1:5001
ML_PORT=5001
```

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `5000` | Port for the Express API and static frontend server |
| `MONGODB_URI` | Embedded memory server | Local or remote MongoDB connection URI |
| `JWT_SECRET` | Fallback dev secret | Signing secret for JWT authentication tokens |
| `ML_SERVICE_URL` | `http://127.0.0.1:5001` | Base URL used by Express to query the Python ML service |
| `ML_PORT` | `5001` | Port on which the Flask ML microservice listens |

## Running the Application

### Production Mode (Single Server)

Build the React frontend and start Express, which serves both the API and `frontend/dist` at `http://localhost:5000`:

```bash
npm run build
npm start
```

### Development Mode (Hot Reload + ML Analytics)

Run each service in its own terminal:

```bash
# Terminal 1 — Express backend (auto-reloads on file changes)
npm run dev

# Terminal 2 — Vite React dev server on http://localhost:5173
npm run dev:client

# Terminal 3 — Python Flask ML microservice on http://localhost:5001
npm run ml
```

### Seeded Demo Accounts

On first startup against an empty database, `backend/config/seed.js` populates two sample gyms so you can test standard operations and multi-tenant isolation immediately:

| Role | Gym | Email | Password |
|---|---|---|---|
| Owner | Iron House Fitness | `vikram@ironhouse.in` | `admin123` |
| Front Desk | Iron House Fitness | `pooja@ironhouse.in` | `staff123` |
| Owner (Tenant 2) | CrossFit Elevate | `rohan@crossfitelevate.in` | `admin123` |

### Running Tests

With the backend server running on port `5000`, run the integration test suite:

```bash
npm test
```

`backend/test/api.test.js` verifies health checks, JWT login, multi-tenant data isolation, dashboard metrics, member creation and profile lookup, Multer avatar uploads, attendance toggling, GST tax receipts, and module endpoints.

## API Documentation

All endpoints except `/api/health`, `/api/auth/register`, and `/api/auth/login` require an `Authorization: Bearer <token>` header.

### Express REST API (`/api`)

| Group | Method & Endpoint | Description |
|---|---|---|
| Health | `GET /api/health` | Service status check |
| Auth | `POST /api/auth/register` | Register a new gym tenant and owner account |
| Auth | `POST /api/auth/login` | Authenticate user and receive a JWT |
| Auth | `GET /api/auth/me` | Return authenticated user and gym profile |
| Dashboard | `GET /api/dashboard` | KPIs, 6-month revenue series, activity feed, expiring members, and peak rush |
| Members | `GET /api/members` | List/search/filter gym members |
| Members | `GET /api/members/:id` | Member profile with attendance, payments, and subscription history |
| Members | `POST /api/members` | Enroll a new member with initial subscription and payment |
| Members | `PATCH /api/members/:id` | Update member details |
| Members | `DELETE /api/members/:id` | Remove a member record |
| Members | `POST /api/members/:id/renew` | Renew membership and record payment |
| Members | `POST /api/members/:id/avatar` | Upload member avatar (`multipart/form-data`, field `avatar`, max 5 MB) |
| Attendance | `GET /api/attendance` | Today's attendance log and occupancy summary |
| Attendance | `POST /api/attendance/check-in` | Check a member into the gym |
| Attendance | `POST /api/attendance/check-out` | Check a member out |
| Attendance | `POST /api/attendance/toggle` | Toggle check-in/check-out state for a member |
| Plans | `GET /api/plans`, `POST /api/plans`, `PATCH /api/plans/:id`, `DELETE /api/plans/:id` | Manage membership plans |
| Payments | `GET /api/payments`, `POST /api/payments`, `GET /api/payments/:id/receipt` | Payment ledger, recording, and GST invoice data |
| Trainers | `GET /api/trainers`, `POST /api/trainers`, `PATCH /api/trainers/:id`, `DELETE /api/trainers/:id` | Coach roster management |
| Classes | `GET /api/classes`, `POST /api/classes`, `POST /api/classes/:id/book`, `POST /api/classes/:id/cancel`, `DELETE /api/classes/:id` | Group class scheduling and seat bookings |
| Reports | `GET /api/reports` | Retention metrics, payment channel breakdown, 7-day attendance trend, and ML analytics |
| Settings | `GET /api/settings`, `PATCH /api/settings/profile`, `POST /api/settings/users` | Gym profile, grace period settings, and staff user creation (`owner` / `manager` only) |

### Python ML Microservice (`http://127.0.0.1:5001`)

| Method & Endpoint | Description |
|---|---|
| `GET /health` | ML service health and loaded model list |
| `POST /api/ml/rush-heatmap` | Computes a 7x17 day-by-hour attendance intensity matrix and peak/quietest hours |
| `POST /api/ml/predict-renewal` | Predicts renewal probability (`0-100%`), risk level, and key factors for one or more members |

## Authentication and Security

- **Stateless JWT Auth:** Login and registration issue 7-day JWTs encoding `{ id, gymId, role }`. The `authenticate` middleware verifies the token and reloads the active user from MongoDB on every protected request.
- **Multi-Tenant Isolation:** Every protected route scopes database reads and writes using `req.user.gymId` rather than trusting tenant IDs supplied by the client.
- **Password Hashing:** User passwords are salted and hashed with `bcryptjs` in a Mongoose `pre('save')` hook before storage.
- **Role-Based Access Control:** Administrative actions such as adding staff users (`POST /api/settings/users`) are restricted to `owner` and `manager` roles via the `authorize` middleware.
- **Upload Validation:** Member avatar uploads are validated by MIME type (JPEG, PNG, WebP, GIF) and capped at 5 MB.

## Machine Learning and Analytics

The Python microservice (`ml-service/`) powers two analytical features consumed by the Dashboard, Member Profiles, and Executive Reports views:

1. **Peak Rush Hours Heatmap:** Aggregates real MongoDB check-in timestamps into a 7-day by 17-hour (5 AM to 9 PM) occupancy grid blended with a baseline gym traffic prior, highlighting both the busiest and quietest windows.
2. **Renewal Probability Forecast:** Uses a `scikit-learn` `StandardScaler` + `LogisticRegression` pipeline over five member features (`attendance_30d`, `days_remaining`, `tenure_months`, payment status, and plan tier) to score each member's renewal likelihood (`Low Risk`, `Moderate Risk`, or `High Churn Risk`) along with readable explanatory factors.

Requests from Express use a 3-second `AbortController` timeout (`backend/services/mlClient.js`) so the core application stays responsive even if the Python service is not running.

## Dark and Light Mode

GymFlow uses centralized CSS custom properties in `frontend/css/styles.css` supporting both a dark theme (default) and a calibrated light theme:

- Switch themes instantaneously from the top navigation bar, the login/register screen, or `Settings > Appearance & System`.
- Preferences persist in `localStorage` (`gymflow_theme`) and sync across open browser tabs.
- An inline script in `frontend/index.html` applies `data-theme` and `colorScheme` before first paint to prevent a flash of the wrong theme on reload.
- SVG charts, hover tooltips, ML heatmaps, modals, tables, dropdowns, and toasts all inherit theme tokens automatically.

## Responsive Design

All 11 views are built to scale from wide desktop monitors (`1440px+`) down to compact mobile screens (`320px`):

- Below `768px`, the fixed sidebar converts into a slide-in navigation drawer with a dimmed backdrop, close button, and `Escape` dismissal.
- KPI grids, dashboard analytics, forms, and modals adapt cleanly across desktop, tablet, and mobile breakpoints without horizontal page overflow.
- Wide data tables and filter bars use smooth touch-friendly horizontal scroll containers.
- Animations respect the user's `prefers-reduced-motion` OS preference.

## GymFlow Command Center

Located at the top of the Dashboard, the **GymFlow Command Center** (`frontend/src/components/CommandCenter.jsx`) combines live operational telemetry into one scannable control panel:

- **Today's Attendance Progress:** Radial gauge showing the percentage of active members checked in today alongside live on-floor and completed session counts.
- **Membership Health:** Segmented status bar displaying active, expiring, and expired member counts with a direct renewal link for the soonest expiring membership.
- **Revenue Performance:** Monthly revenue total, month-over-month trend styling, 6-month cumulative revenue, and a shortcut to the peak floor hour report.
- **Daily Pulse & Quick Shortcuts:** Direct actions for Check-In, Member Enrollment, Payment Recording, and Reports alongside clickable chips for recent activity.

## Future Improvements

- Automated WhatsApp/SMS renewal reminders and invoice delivery.
- Online payment gateway integration (Razorpay / Stripe webhooks) for self-service renewals.
- Automated recurring billing and membership freeze/pause support.
- Persisting and periodically retraining the renewal prediction model on live tenant historical data.
- Role-specific permissions and audit logs for staff edits and deletions.

## License

MIT

## Project Credits

Made by:

- Yash Makkar — 2410992919
- Brahmjot Singh — 2410993153
- Tiya Garg — 2410992572
- Paras Dhiman — 2410992554
- Parnika Nagpal - 2410992831
