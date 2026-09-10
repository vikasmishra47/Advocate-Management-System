# Advocate Management API

Express + MongoDB REST API for Sharma and Associates.

Base URL: `http://localhost:5000/api/v1`

All routes except `POST /auth/register`, `POST /auth/login`, and `GET /health` require `Authorization: Bearer <token>`.

Success responses: `{ success: true, data }`
Error responses: `{ success: false, message, errors? }`

## Auth

| Method | Path | Body |
| --- | --- | --- |
| POST | `/auth/register` | `{ name, email, password, role?, firmName? }` |
| POST | `/auth/login` | `{ email, password }` |
| GET | `/auth/me` | — |
| POST | `/auth/forgot-password` | `{ email }` |
| POST | `/auth/reset-password` | `{ token, password }` |
| GET | `/users/me` | Profile (name, email, role, firmName) |
| PUT | `/users/me` | `{ name?, email?, firmName?, currentPassword? }` — current password required when email changes |
| POST | `/users/me/change-password` | `{ currentPassword, newPassword, confirmNewPassword }` — invalidates existing JWTs |

Roles: `admin` \| `advocate` \| `paralegal`.

## Cases

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/cases` | Query: `court`, `client`, `status` |
| POST | `/cases` | `{ title, caseNumber, client, court, status?, filingDate, nextHearingDate?, notes? }` |
| GET | `/cases/:id` | Includes hearings |
| PUT | `/cases/:id` | Full update |
| DELETE | `/cases/:id` | Also removes linked hearings |

## Clients

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/clients` | Query: `q` (name/email/phone). Includes `caseCount` |
| POST | `/clients` | `{ name, phone, email, address? }` |
| GET | `/clients/:id` | Includes linked `cases` |
| PUT | `/clients/:id` | Full update |
| DELETE | `/clients/:id` | Admin only |

## Drafts

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/drafts` | |
| POST | `/drafts` | `{ title, type, templateName?, fields?, linkedCase?, content? }` — server fills content from `templateName` + `fields` |
| POST | `/drafts/generate-ai` | `{ facts, linkedCase?, title? }` creates an AI-assisted draft |
| POST | `/drafts/:id/generate-ai` | Regenerates an existing draft |
| PUT | `/drafts/:id` | `{ title?, content?, status? }` |
| DELETE | `/drafts/:id` | |

## Registry

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/registry` | |
| POST | `/registry` | `{ client, propertyDescription, state, deedType? }` |
| POST | `/registry/calculate-stamp-duty` | `{ value, state, propertyType? }` |
| PATCH | `/registry/:id/stage` | `{ stage? }` — omit stage to advance one step |
| PATCH | `/registry/:id/checklist` | `{ item }` or `{ index }` and optional `{ checked }` |
| PUT / DELETE | `/registry/:id` | |

## Documents

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/documents` | Query: `client`, `grouped=true` |
| POST | `/documents` | `multipart/form-data`: `file`, `client` |
| DELETE | `/documents/:id` | Removes file from disk |

## Hearings

| Method | Path | Body |
| --- | --- | --- |
| GET | `/hearings` | Query: `case` |
| POST | `/hearings` | `{ case, date, time, court, notes? }` |
| PUT / DELETE | `/hearings/:id` | |

## Case status

Automated lookup is **off** by default (`CASE_STATUS_PROVIDER=manual`). There is no scrape of eCourts. See `docs/napix-setup.md`.

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/cases/:id/status-provider` | Active provider, whether fetch is automated, official portal URL, cause-list source |
| POST | `/cases/:id/sync` | Manual fields (`nextHearingDate`, `status`, `stage`, `lastHearingOutcome`) or, if a configured automated provider is active, a live refresh |
| POST | `/cases/:id/ecourts-refresh` | Alias of `/sync` |

## Dashboard

`GET /dashboard/stats` → `{ totalCases, hearingsThisWeek, pendingDrafts, registryInProgress }`
