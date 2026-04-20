# Society Management System (SMC)

Production-style full-stack Society Management System built with:
- React.js frontend (mobile-first responsive UI)
- Node.js + Express backend
- MongoDB + Mongoose
- JWT authentication + role-based access
- PDF receipt generation

## Features Implemented

### Roles
- Admin
- Society Manager
- User

## Updated Society/Manager Flow

- Admin creates a society directly.
- While creating a society, admin provides manager email and optional password.
- If manager does not exist, account is auto-created as role `manager`.
- If manager password is left blank, system auto-generates one and returns it in API/UI response.
- Admin can add multiple managers to the same society later.
- Managers can reset password after login via `POST /api/auth/change-password`.

### Authentication
- JWT signup/login
- Protected routes
- Role-based authorization middleware
- Manual admin creation via seed script

### Society Join Flow
- User submits invite code + resident details
- Manager approves/rejects request
- User membership status updated

### Manager Panel
- Approve/reject join requests
- Manage members
- Create maintenance bills
- Add dynamic extra charges
- Verify manual payments (cash/UPI/bank transfer)
- Auto-generate receipts
- Post notices
- Handle complaints

### User Panel
- Join society via invite code
- View bills
- Submit payment requests
- Download receipt PDFs
- Raise complaints
- View notifications

### Additional
- Multi-society data model support
- Notifications collection
- Audit logs
- Search/filter support on key APIs

## Project Structure

- backend: Express API + MongoDB models + business logic
- frontend: React responsive app

## Setup

## 1) Install dependencies

At project root:

```bash
npm install
```

## 2) Configure environment files

Backend:

1. Copy backend/.env.example to backend/.env
2. Update values as needed (Mongo URI, JWT secret)

Frontend:

1. Copy frontend/.env.example to frontend/.env
2. Keep VITE_API_URL as backend API URL

## 3) Seed admin user

```bash
npm run seed:admin --prefix backend
```

If login credentials become out-of-sync, reset known test users:

```bash
npm run reset:users --prefix backend
```

Default reset credentials:
- Admin: admin@example.com / ChangeMe123!
- User: user@example.com / User@12345
- Manager: manager@example.com / Manager@12345

## 4) Start in development

```bash
npm run dev
```

This runs backend and frontend concurrently.

- Frontend: http://localhost:5173
- Backend: http://localhost:5000

## API Overview

Base URL: /api

- /auth (signup, login, me)
- /societies (create/list/invite lookup/managers list)
- /join-requests (submit/list/review)
- /bills (create/list)
- /payments (create request/list/review)
- /receipts (list/download PDF)
- /notices (create/list)
- /complaints (create/list/update)
- /notifications (list/mark read)
- /audit-logs (list)

## Production Notes

- Use strong JWT secret
- Add rate limiting and request throttling in production
- Add centralized logger (Winston/Pino) for API and audits
- Configure reverse proxy and HTTPS
- Add caching for dashboard-heavy endpoints
- Add integration tests (API + UI)

## Build Status

- Backend sanity import check: passed
- Frontend production build: passed

