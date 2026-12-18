# LegalHelp — Advocate Management System

[![CI](https://github.com/vikasmishra47/Advocate-Management-System/actions/workflows/ci.yml/badge.svg)](https://github.com/vikasmishra47/Advocate-Management-System/actions/workflows/ci.yml)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-20-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.21-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![JWT](https://img.shields.io/badge/Auth-JWT%20RBAC-000000?logo=jsonwebtokens&logoColor=white)](https://jwt.io/)
[![Tests](https://img.shields.io/badge/Tests-Jest%20%2B%20Supertest-C21325?logo=jest&logoColor=white)](https://jestjs.io/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-000000?logo=vercel&logoColor=white)](https://advocate-management-system-three.vercel.app)

Full-stack legal case management for an Indian law firm (demo firm: **Sharma and Associates**). React client, Express REST API, MongoDB. The product brand is **LegalHelp**.

> **Live Demo:** https://advocate-management-system-three.vercel.app *(See [Demo accounts](#demo-accounts) below to sign in.)*

## Architecture

```mermaid
flowchart TB
    UI["React 18 + Vite Client<br/>(Dashboard, Cases, Registry, Calendar, Portal)"] -->|"REST /api/v1/* (Bearer JWT)"| API["Express 4 REST API<br/>(Node.js / Vercel Serverless api/index.js)"]
    API --> AUTH["Auth & RBAC Middleware<br/>(admin, advocate, client)"]
    AUTH --> CTRL["Domain Controllers & Services<br/>(Cases, Clients, Drafts, Stamp Duty, GST/ITR)"]
    CTRL --> DB[("MongoDB / Mongoose")]
    CTRL --> FILES[("Document Storage<br/>server/uploads")]
    CTRL --> EXT["Swappable Case Status Providers<br/>(Manual, NAPIX, Vendor)"]
```

## Request Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor A as Advocate / Client
    participant FE as React Client
    participant BE as Express API (/api/v1)
    participant DB as MongoDB

    A->>FE: Sign in
    FE->>BE: POST /api/v1/auth/login
    BE->>DB: Verify bcryptjs hash
    BE-->>FE: JWT Token + User Role (admin / advocate / client)

    A->>FE: Create Case / Calculate Stamp Duty / Upload Doc
    FE->>BE: Request + Authorization: Bearer JWT
    BE->>BE: Validate payload (express-validator) & RBAC
    BE->>DB: Persist Case / Registry / Activity log
    BE-->>FE: JSON Response
```

## Repository Structure

```
Advocate-Management-System/
├── api/             Vercel serverless Express entry point
├── client/          React 18 + Vite frontend
├── server/          Node + Express + Mongoose REST API & Jest test suites
└── README.md
```

## Features

- JWT auth (register / login / role-aware logout)
- Dashboard command center: welcome strip, six stat cards with trends/sparklines, bento-grid widgets, and a live activity feed
- Cases and clients with full CRUD
- Template and AI-assisted drafting (templated generation; swap in an LLM later)
- Property registry: deed templates, stamp duty calculator, document checklist, status tracker
- Per-client document folders (local disk upload)
- Hearing calendar (list + month grid)

## Prerequisites

- Node.js 18+
- MongoDB running locally, or an Atlas connection string

## Setup

```bash
cd advocate-management
npm run install:all
```

Copy environment files (do not commit real `.env` files):

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Edit `server/.env`:

| Variable | Example |
| --- | --- |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/advocate_management` |
| `JWT_SECRET` | a long random string |
| `PORT` | `5000` |
| `CLIENT_URL` | `http://localhost:5173` |
| `JWT_EXPIRES_IN` | `7d` |
| `UPLOAD_DIR` | `uploads` |

`client/.env` already points at `http://localhost:5000/api/v1`.

Seed demo records (Ravi Kumar, Meena Enterprises, Anita Sharma, Vikram Traders):

```bash
npm run seed
```

## Default demo login

`npm run seed` creates (and **replaces**) demo data. Passwords are hashed before they are stored — MongoDB never keeps the plaintext. To change a demo login, edit the values in `server/utils/seed.js` and re-run `npm run seed`.

| Account | Email | Password | Role |
| --- | --- | --- | --- |
| Staff admin | `advocate@sharma.law` | `Password123` | admin |
| Staff | `rahul@sharma.law` | `Password123` | advocate |
| Staff | `rohan@sharma.law` | `Password123` | advocate |
| Client portal | `ravi.portal@email.com` | `Password123` | client |

Once the app is running, change your own name, email, or password from **Account settings** (user menu in the top bar). After a password change you will be asked to sign in again; existing sessions are invalidated.

## Run in development

From the repo root (API on :5000, Vite on :5173):

```bash
npm run dev
```

Or two terminals:

```bash
npm run dev:server
npm run dev:client
```

Open http://localhost:5173

## Tests

```bash
npm test
```

Backend tests (Jest + Supertest + in-memory MongoDB) cover auth, case CRUD, and stamp duty calculation.

## API summary

Base: `/api/v1` — all resource routes require `Authorization: Bearer <token>` except `/auth/register` and `/auth/login`.

| Resource | Prefix |
| --- | --- |
| Auth | `/auth` (`POST /register`, `POST /login`, `GET /me`, password reset) |
| Users | `/users` (`GET /`, `GET /me`, `PUT /me`, `POST /me/change-password`) |
| Cases | `/cases` |
| Clients | `/clients` |
| Drafts | `/drafts` (+ `POST /generate-ai`, `POST /:id/generate-ai`) |
| Registry | `/registry` (+ `POST /calculate-stamp-duty`, `PATCH /:id/stage`, `PATCH /:id/checklist`) |
| Documents | `/documents` |
| Hearings | `/hearings` |
| Dashboard | `/dashboard/stats` |
| Activity | `/activity` |

See `server/README.md` for request/response shapes.

## Notes

- Stamp duty rates live in `server/services/stampDutyService.js` (6% duty / 1% registration per state) and can be replaced with official tables without changing the UI.
- Case status defaults to **manual sync** plus an official eCourts / High Court deep-link. Automated fetch is a swappable provider (`CASE_STATUS_PROVIDER=napix` or `vendor`) — see `docs/napix-setup.md`. The app does not scrape court portals or bypass CAPTCHAs.
- AI drafting is a templating service in `server/services/draftGenerationService.js`. Generated text must be reviewed before filing.
- Uploaded files are stored under `server/uploads/` (gitignored). Point `documentUploadService` at S3 later without changing controllers.

## Troubleshooting

**`connect ECONNREFUSED 127.0.0.1:27017`** — MongoDB is not running. Start local `mongod`, or set `MONGO_URI` in `server/.env` to an Atlas connection string, then `npm run seed` and `npm run dev` again.

**Windows native-module errors** — password hashing uses `bcryptjs` (bcrypt-compatible, no C++ toolchain required).

## License

This project is licensed under the [MIT License](LICENSE).
