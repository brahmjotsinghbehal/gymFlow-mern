# GymFlow — Architecture & Technical Notes

GymFlow is a multi-tenant gym management web application built with **React**, **Node.js**, **Express.js**, **Multer**, **JWT**, and **MongoDB (Mongoose)**.

---

## 1. System Overview

```
┌────────────────────────────────────────────────────────────────────────┐
│                      CLIENT (React 19 + Vite SPA)                      │
│   React Views • Modal & Toast Contexts • SVG Charts • SakuraRain       │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ HTTP Requests (Bearer JWT / Multipart)
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        EXPRESS.JS APPLICATION                          │
│  ├── Middleware Pipeline (CORS, JSON Parser, Static /uploads & /dist)  │
│  ├── JWT Authentication & Tenant Isolation Middleware                  │
│  ├── Multer Multipart Form Parser (Avatar Uploads)                     │
│  └── Modular REST Routers (Auth, Members, Attendance, Plans, etc.)     │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ Queries Scoped by `gymId`
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                     MONGODB / MONGOOSE DATA LAYER                      │
│  ├── Gym Tenant Collection                                             │
│  ├── User Accounts (bcrypt Password Hashes, Role-Based Access)         │
│  ├── Member CRM (Avatars, Emergency Contacts, Dynamic Statuses)        │
│  └── Plans, Subscriptions, Attendance Logs, & Payment Ledger           │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Core Technologies

### React (Frontend)
- **Where:** `frontend/src/` (`App.jsx`, `components/`, `views/`).
- **Details:** Single-page application built with React functional components, hooks (`useState`, `useEffect`, `useCallback`, `useContext`), and Vite. Includes a `ToastProvider` context, reusable `Modal`, `CommandPalette` (`Ctrl+K`), `ReceiptModal`, animated SVG charts (`RevenueChart`, `AttendanceBars`), and `SakuraRain` from `sakura-rain/react`.

### Express.js (Backend)
- **Where:** `backend/server.js`, `backend/routes/`, `backend/controllers/`, `backend/utils/asyncHandler.js`.
- **Details:** Modular REST API routing with centralized async error forwarding via `asyncHandler` and global error middleware. Serves both API endpoints and the built React bundle (`frontend/dist`).

### Multer (File Uploads)
- **Where:** `backend/middleware/upload.js`, `POST /api/members/:id/avatar` in `backend/routes/member.routes.js`.
- **Details:** Parses `multipart/form-data` streams for member profile photos, validates image MIME types (JPEG, PNG, WebP, GIF), enforces a 5MB size limit, and writes collision-free filenames to `uploads/avatars/`.

### JSON Web Tokens (JWT)
- **Where:** `backend/controllers/auth.controller.js`, `backend/middleware/auth.js`, `frontend/src/api.js`.
- **Details:** Stateless authentication encoding `{ id, gymId, role }`. Every protected route reads `req.user.gymId` from the verified token rather than trusting client-supplied tenant IDs, guaranteeing multi-tenant isolation.

### MongoDB & Mongoose
- **Where:** `backend/config/db.js`, `backend/models/`, `backend/config/seed.js`.
- **Details:** Document schemas for `Gym`, `User`, `Member`, `Plan`, `Subscription`, `Attendance`, `Payment`, `Trainer`, and `Class`. Uses compound indexes (`{ gymId: 1, phone: 1 }`) and aggregation pipelines for payment channel analytics. Falls back to `mongodb-memory-server` automatically when `MONGODB_URI` is not set.
