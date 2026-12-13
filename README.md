# GymFlow

A multi-tenant gym management SaaS application built with **React**, **Node.js**, **Express**, **MongoDB**, **JWT**, and **Multer**.

GymFlow is designed to replace slow, cluttered gym admin panels with a fast, dark-first interface for managing members, front-desk check-ins, subscriptions, GST billing, trainers, and group classes.

---

## Why I Built This

Most local gym management tools are either bloated legacy desktop apps or spreadsheets paired with manual WhatsApp reminders. During peak morning and evening hours, front-desk staff need to check members in within seconds, track expiring plans before revenue leaks, and generate proper GST receipts without jumping through five different screens.

GymFlow brings those workflows into a single, responsive React workspace backed by a multi-tenant Express API.

---

## Tech Stack

- **Frontend:** React 19, Vite, custom CSS design system (`#09090B` dark palette), SVG charts, and `sakura-rain` for subtle ambient UI effects.
- **Backend:** Node.js, Express.js, modular route/controller structure with `asyncHandler`.
- **Database:** MongoDB with Mongoose ODM (plus `mongodb-memory-server` fallback for zero-config local runs).
- **Auth & Security:** Stateless JWT authentication (`Authorization: Bearer <token>`), `bcryptjs` password hashing, and strict `gymId` tenant scoping.
- **File Uploads:** Multer disk storage with MIME-type validation and 5MB size limits for member profile avatars.

---

## Core Features

- **Dashboard:** Live KPIs (active members, today's attendance, monthly revenue, expiring plans), SVG revenue trajectory & weekly attendance charts, activity feed, and 1-click renewal shortcuts.
- **Members CRM:** Searchable and filterable member table (*All, Active, Expiring Soon, Expired*), grouped Add Member modal, and a 4-tab member profile (*Overview, Attendance, Payments, Membership History*) with avatar upload.
- **Fast Attendance Desk:** Instant search autocomplete with 1-click check-in / check-out toggle and live floor occupancy counter.
- **Plans & Subscriptions:** Create, edit, and archive membership tiers with active subscriber counts.
- **Billing & GST Invoices:** Payment ledger supporting UPI, Cash, Card, and NetBanking, plus printable 18% inclusive GST tax receipts.
- **Trainers & Classes:** Coach roster with shift schedules, group class calendar, capacity bars, and seat booking.
- **Reports & Settings:** Retention metrics, payment channel breakdown, CSV report export, gym profile/GSTIN configuration, and team role management.
- **Command Palette (`Ctrl + K`):** Keyboard-driven navigation and quick member lookup across the app.

---

## Getting Started

### Prerequisites
- Node.js (v18+)
- npm

### 1. Install dependencies
```bash
npm install
```

### 2. Build the React frontend
```bash
npm run build
```

### 3. Start the server
```bash
npm start
```
The app will be available at **`http://localhost:5000`**.

For frontend development with hot reload:
```bash
# Terminal 1 (Backend)
npm run dev

# Terminal 2 (Vite React Dev Server)
npm run dev:client
```

### Demo Accounts
On startup, the database seeds sample data for two gyms so you can test both normal operations and multi-tenant isolation:

| Role | Gym | Email | Password |
|---|---|---|---|
| Owner | Iron House Fitness | `vikram@ironhouse.in` | `admin123` |
| Front Desk | Iron House Fitness | `pooja@ironhouse.in` | `staff123` |
| Owner (Tenant 2) | CrossFit Elevate | `rohan@crossfitelevate.in` | `admin123` |

---

## Running Tests

```bash
npm test
```
Runs the end-to-end API test suite (`backend/test/api.test.js`) covering health checks, JWT Token login, multi-tenant data isolation, member CRUD, Multer avatar uploads, attendance toggling, GST receipts, and reports.

---

## Project Structure

```text
gymflow/
├── backend/
│   ├── config/         # Database connection (URI + memory fallback) and seed data
│   ├── controllers/    # Request handlers for each domain
│   ├── middleware/     # JWT auth guard and Multer upload config
│   ├── models/         # Mongoose schemas (Gym, User, Member, Plan, Payment, etc.)
│   ├── routes/         # Express API routers
│   ├── test/           # Integration test suite
│   ├── utils/          # asyncHandler helper
│   └── server.js       # Express entry point
├── frontend/
│   ├── css/            # Design system and UI animations
│   ├── src/
│   │   ├── components/ # Icons, Modal, Toast, Charts, CommandPalette, ReceiptModal
│   │   ├── views/      # React views (Dashboard, Members, Attendance, Payments, etc.)
│   │   ├── api.js      # Fetch client with JWT header injection
│   │   ├── App.jsx     # Shell layout, routing, and SakuraRain integration
│   │   └── main.jsx    # React entry point
│   ├── index.html
│   └── vite.config.js
├── uploads/avatars/    # Stored member profile photos
└── package.json
```

---

## License

MIT

## Project Credits

Made by:

- Yash Makkar — 2410992919
- Brahmjot Singh — 2410993153
- Tiya Garg — 2410992572
- Paras Dhiman — 2410992554
- Parnika Nagpal
