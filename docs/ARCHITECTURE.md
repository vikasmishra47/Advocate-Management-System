# LegalHelp — technical architecture

This document describes the **current** LegalHelp codebase (`advocate-management/`: React/Vite client + Express/MongoDB server). It is generated from the repository as it exists, not from earlier planning prompts. Where a planned feature was never wired, that is called out.

---

## 1.1 System overview

LegalHelp is a practice-management SPA for an Indian law firm (demo firm: Sharma and Associates). Advocates, admins, and paralegals run cases, clients, hearings, drafts, property registry, ITR/GST trackers, documents, research, and reporting from a staff UI; a separate client-portal role sees only that client’s matters and shared files. The shape is a React 18 + Vite SPA talking to a versioned REST API (`/api/v1/*`) on Express, with MongoDB via Mongoose as the system of record and local-disk uploads for documents. The distinctive design principle is a **swappable-provider pattern** for external data: court case-status (manual / NAPIX / licensed vendor), GSTIN / MCA / Udyam verification, judgment and research feeds, WhatsApp, and Razorpay are all isolated behind small service modules that fail clearly when credentials are missing — so the product ships on manual workflows today and can swap in licensed sources later without rewriting controllers or UI.

---

## 1.2 High-level architecture

```mermaid
flowchart TD
  Browser["Browser — React SPA<br/>(Vite / React Router)"]
  API["REST API — Express<br/>/api/v1/*"]
  DB[(MongoDB<br/>advocate_management)]
  Disk["Local disk<br/>server/uploads"]

  Browser -->|"Axios + JWT Bearer"| API
  API -->|"Mongoose"| DB
  API -->|"multer static /uploads"| Disk

  subgraph Ext["External integrations"]
    IFSC["IFSC lookup<br/>Razorpay public API<br/>live by default"]
    NAPIX["NAPIX / API Setu<br/>case status"]
    Vendor["Licensed case-status vendor<br/>VENDOR_* or ECOURTS_*"]
    GSTIN["GSTIN KYC vendor"]
    MCA["MCA company master vendor"]
    Udyam["Udyam / MSME vendor"]
    Judg["Commercial judgment search<br/>JUDGMENT_*"]
    Research["Commercial research metadata<br/>RESEARCH_*"]
    Twilio["Twilio WhatsApp"]
    Razorpay["Razorpay payment links"]
    Courts["Official court portals<br/>link-out only — not scraped"]
  end

  API -.->|"IFSC_PROVIDER=razorpay"| IFSC
  API -.->|"inactive until NAPIX_API_KEY + NAPIX_BASE_URL"| NAPIX
  API -.->|"inactive until VENDOR_API_KEY + VENDOR_BASE_URL"| Vendor
  API -.->|"inactive until GSTIN_PROVIDER + key + base URL"| GSTIN
  API -.->|"inactive until MCA_PROVIDER + key + base URL"| MCA
  API -.->|"inactive until UDYAM_PROVIDER + key + base URL"| Udyam
  API -.->|"inactive until JUDGMENT_PROVIDER + key + base URL"| Judg
  API -.->|"inactive until RESEARCH_PROVIDER + key + base URL"| Research
  API -.->|"inactive until TWILIO_ACCOUNT_SID / AUTH_TOKEN / WHATSAPP_FROM"| Twilio
  API -.->|"inactive until RAZORPAY_KEY_ID + RAZORPAY_KEY_SECRET"| Razorpay
  Browser -.->|"Open in new tab"| Courts
```

Dashed edges are **genuinely inactive** in the current `server/.env` (only `PORT`, `NODE_ENV`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, `UPLOAD_DIR` are set). IFSC is the exception: `ifscService` defaults to Razorpay’s public IFSC API and needs no key. Official court / GST / MCA / Udyam portals are CAPTCHA-gated; the app links out and does not scrape them.

There is **no separate email/SMTP service** in this repo. Hearing reminders that would go out over WhatsApp live in `notificationService.js` (Twilio). In-app notifications (`Notification` model + `inAppNotificationService`) work without Twilio.

---

## 1.3 Request lifecycle — advocate creates a new case

This traces the real path: `CaseFormModal` → `caseService.createCase` → `POST /api/v1/cases` → auth + staff + validation → `caseController.create` → MongoDB → toast + refetch.

```mermaid
sequenceDiagram
  actor Advocate
  participant Modal as CaseFormModal
  participant Conflict as conflictService
  participant Axios as Axios api.js
  participant Auth as middleware/auth.js
  participant Staff as middleware/roles.requireStaff
  participant Val as caseRules + validate
  participant Ctrl as caseController.create
  participant ClientM as Client model
  participant CaseM as Case model
  participant HearingM as Hearing model
  participant TaskM as Task / TaskTemplate
  participant Log as activityLogService
  participant Mongo as MongoDB
  participant App as AppContext
  participant Toast as ToastStack
  participant Hook as useCases / useAsyncResource

  Advocate->>Modal: Fill New case form, click Save
  Modal->>Modal: validateFields(form, caseRules)
  Modal->>Conflict: POST /conflict-check name + opposingParty
  Conflict-->>Modal: warning + matches (optional pause)
  Advocate->>Modal: Proceed anyway if warned
  Modal->>Axios: POST /cases payload
  Axios->>Axios: Attach Bearer token from localStorage
  Axios->>Auth: Express pipeline
  Auth->>Auth: jwt.verify(JWT_SECRET), load User
  Auth->>Staff: role in admin|advocate|paralegal
  Staff->>Val: express-validator caseRules
  Val->>Ctrl: controller.create
  Ctrl->>ClientM: findById(body.client)
  ClientM->>Mongo: find
  Ctrl->>CaseM: Case.create(casePayload)
  CaseM->>Mongo: insert Case
  Ctrl->>ClientM: linkedCases.push + save
  alt nextHearingDate present
    Ctrl->>HearingM: Hearing.create auto from filing
    HearingM->>Mongo: insert Hearing
  end
  opt taskTemplate id
    Ctrl->>TaskM: TaskTemplate.findById + Task.insertMany
    TaskM->>Mongo: insert Tasks
  end
  Ctrl->>Log: logFromRequest created case
  Log->>Mongo: insert ActivityLog
  Ctrl-->>Axios: 201 { success, data: populated Case }
  Axios-->>Modal: saved case
  Modal->>App: addToast("Case created", success)
  Modal->>App: bumpData() increments dataVersion
  App->>Toast: AnimatePresence + SPRING (or duration 0 if reduced motion)
  App->>Hook: useAsyncResource deps include dataVersion
  Hook->>Axios: GET /cases
  Hook-->>Advocate: List / kanban re-renders with new row
```

Notable real details, not a generic REST sketch:

- Client-side validation in `client/src/utils/validators.js` runs **before** the network call.
- First save of a *new* case calls `POST /api/v1/conflict-check` (`conflictCheckService`). A match does not block filing; the modal shows a warning and the button becomes “Proceed anyway”.
- `app.js` mounts `auth` then `requireStaff` on `/api/v1/cases` before `caseRoutes`. The route itself adds `caseRules` + `validate` then `controller.create`.
- Create also patches the client’s `linkedCases`, optionally creates a hearing (“Auto-created from case filing”), optionally copies a `TaskTemplate` into `Task` docs, and writes an `ActivityLog`.
- UI refresh is not a global store: `bumpData()` bumps `dataVersion` in `AppContext`, which every `useAsyncResource` hook lists as a dependency.

---

## 1.4 Database schema / ER diagram

All 24 Mongoose models exported from `server/models/index.js`. Cardinality is from `ref` fields (MongoDB does not enforce FKs).

```mermaid
erDiagram
  User ||--o{ Client : createdBy
  User ||--o| Client : linkedClient
  User ||--o{ Case : assignedTo
  User ||--o{ Draft : createdBy
  User ||--o{ DocumentFile : uploadedBy
  User ||--o{ Delegation : fromUser
  User ||--o{ Delegation : toUser
  User ||--o{ ITRFiling : assignedTo
  User ||--o{ GSTFiling : assignedTo
  User ||--o{ ActivityLog : actor
  User ||--o{ Notification : receives
  User ||--o{ TimeEntry : logs
  User ||--o{ Expense : createdBy
  User ||--o{ Invoice : createdBy
  User ||--o{ Task : assignedTo
  User ||--o{ ESignRequest : createdBy
  User ||--o{ RateTable : updatedBy
  User ||--o{ SavedResearch : owns
  User ||--o{ CaseAnnotation : owns
  User ||--o{ SearchHistory : owns
  User ||--o{ Case : lastSyncedBy

  Client ||--o{ Case : has
  Client ||--o{ RegistryItem : has
  Client ||--o{ DocumentFile : has
  Client ||--o{ ITRFiling : has
  Client ||--o{ GSTFiling : has
  Client ||--o{ Invoice : billed

  Case ||--o{ Hearing : listed
  Case ||--o{ Draft : linkedCase
  Case ||--o{ DocumentFile : optional
  Case ||--o{ Delegation : optional
  Case ||--o{ TimeEntry : billedTime
  Case ||--o{ Expense : costs
  Case ||--o{ Invoice : optional
  Case ||--o{ Task : checklist
  Case ||--o{ SavedResearch : linkedCase
  Case ||--o{ StatuteReference : relatedCaseIds

  DocumentFile ||--o{ ESignRequest : document
  TaskTemplate ||--o{ Task : appliedOnCreate

  User {
    ObjectId _id
    string name
    string email
    string passwordHash
    string role
    string firmName
    ObjectId linkedClient
  }

  Client {
    ObjectId _id
    string name
    string phone
    string email
    string address
    string gstin
    string cin
    string udyamNumber
    string ifsc
    string bankName
    ObjectId createdBy
    ObjectId linkedCases
  }

  Case {
    ObjectId _id
    string title
    string caseNumber
    ObjectId client
    string court
    string status
    date filingDate
    date nextHearingDate
    ObjectId assignedTo
    string cnrNumber
    date lastSyncedAt
    string opposingParty
    string caseType
    string caseOutcome
    date limitationDate
    array orderSheet
  }

  Hearing {
    ObjectId _id
    ObjectId case
    date date
    string time
    string court
    string bench
    string status
    number itemNumber
    boolean reminder2DaySent
    boolean reminderMorningSent
  }

  Draft {
    ObjectId _id
    string title
    string type
    string templateName
    ObjectId linkedCase
    string content
    string status
    ObjectId createdBy
  }

  RegistryItem {
    ObjectId _id
    ObjectId client
    string propertyDescription
    string state
    string stage
    string deedType
    array checklist
  }

  DocumentFile {
    ObjectId _id
    ObjectId client
    string fileName
    string fileUrl
    number fileSize
    ObjectId uploadedBy
    ObjectId case
    boolean sharedWithClient
    array signatures
  }

  Delegation {
    ObjectId _id
    ObjectId fromUser
    ObjectId toUser
    ObjectId case
    string description
    string status
  }

  ITRFiling {
    ObjectId _id
    ObjectId client
    string assessmentYear
    string itrType
    string stage
    date dueDate
    date filedDate
    number refundAmount
    ObjectId assignedTo
    array checklist
  }

  GSTFiling {
    ObjectId _id
    ObjectId client
    string gstin
    string periodType
    string period
    string returnType
    string stage
    date dueDate
    number taxPayable
    ObjectId assignedTo
    array checklist
  }

  ActivityLog {
    ObjectId _id
    ObjectId actor
    string actorName
    string action
    string targetType
    string targetLabel
    date timestamp
  }

  Notification {
    ObjectId _id
    ObjectId user
    string type
    string title
    string body
    string link
    boolean read
  }

  TimeEntry {
    ObjectId _id
    ObjectId case
    ObjectId user
    string description
    date startTime
    date endTime
    number durationMinutes
    boolean billable
    number hourlyRate
    boolean invoiced
  }

  Expense {
    ObjectId _id
    ObjectId case
    string description
    string category
    number amount
    date date
    boolean billable
    boolean invoiced
    ObjectId createdBy
  }

  Invoice {
    ObjectId _id
    ObjectId client
    ObjectId case
    string invoiceNumber
    array lineItems
    number gstRate
    number total
    string status
    date dueDate
    string paymentLink
    string clientGstin
    string gstinWarning
    ObjectId createdBy
  }

  Counter {
    string _id
    number seq
  }

  TaskTemplate {
    ObjectId _id
    string name
    string caseType
    array items
  }

  Task {
    ObjectId _id
    ObjectId case
    string label
    boolean completed
    ObjectId assignedTo
    date dueDate
  }

  ESignRequest {
    ObjectId _id
    ObjectId document
    string token
    string recipientEmail
    string status
    date signedAt
    date expiresAt
    ObjectId createdBy
  }

  RateTable {
    ObjectId _id
    string key
    mixed rates
    date lastUpdated
    string sourceNote
    ObjectId updatedBy
  }

  SavedResearch {
    ObjectId _id
    ObjectId user
    string title
    ObjectId linkedCase
    array items
  }

  CaseAnnotation {
    ObjectId _id
    ObjectId user
    string documentUrl
    array highlights
  }

  SearchHistory {
    ObjectId _id
    ObjectId user
    string query
    mixed filters
    number resultCount
    date searchedAt
  }

  StatuteReference {
    ObjectId _id
    string actName
    string sectionNumber
    string sectionTitle
    string sectionText
    ObjectId relatedCaseIds
  }
```

`Counter` is a numeric sequence helper (`invoiceNumberService` uses `Counter.next`). `Case.orderSheet` is a subdocument array (`source`: `hearing` | `ecourts` | `manual`). Indexes exist on common filters (case number, client+court+status, CNR, limitation date, invoice uniqueness, statute act+section uniqueness, per-user annotation uniqueness on `documentUrl`).

---

## 1.5 Folder structure walkthrough

The app lives in `advocate-management/`, not the workspace root. Trees below omit `node_modules`, `dist`, and `.mongo-data`.

### Repository root (`advocate-management/`)

| Path | Responsibility |
| --- | --- |
| `client/` | React 18 + Vite SPA |
| `server/` | Express API, Mongoose, jobs, tests |
| `docs/` | Setup notes (`napix-setup.md`, `external-data-setup.md`, `research-provider-setup.md`, `judgment-pdf-verification.md`) plus this architecture pack |
| `package.json` | Workspace scripts: `dev`, `seed`, `test`, `install:all` |

### Client (`client/src/`)

```
client/
├── public/          PWA: manifest, sw.js, icons
├── index.html
├── vite.config.js   port 5173, /api proxy → :5000, manualChunks (pdf, charts, dnd, cmdk)
└── src/
    ├── App.jsx      route table (lazy pages)
    ├── main.jsx     SW register + CSS
    ├── components/  shared UI (Panel, Modal, KanbanBoard, ToastStack, …) + auth/
    ├── context/     AuthContext, AppContext (toasts/modals/dataVersion), TimerContext
    ├── hooks/       useAsyncResource + one hook per resource (useCases, useClients, …)
    ├── layouts/     AppLayout, AuthLayout, PortalLayout
    ├── pages/       staff pages + pages/portal/
    ├── services/    Axios wrappers (one file per API area)
    ├── styles/      app.css, theme.css, responsive.css, auth.css
    └── utils/       motion tokens, nav, constants, validators, offlineQueue
```

**Deviations from a “pages + generic components” plan:** two-tier mobile nav (`MobileBottomNav` + `MoreNavSheet`) because the sidebar outgrew a single tab bar; command palette (`cmdk`); PWA + `offlineQueue` for mutating requests while offline; research split across `/research`, `/research/saved`, `/research/statutes` with `/judgments` as a **redirect**; `JudgmentSearchPage` is not a real page anymore.

### Server (`server/`)

```
server/
├── app.js           createApp(): helmet, cors, mounts
├── server.js        loadEnv, connectDB, listen, startScheduler
├── config/          env.js, db.js
├── middleware/      auth, roles, roleCheck, validate, notFound, errorHandler
├── routes/          one router per resource (31 files)
├── controllers/     one controller per resource
├── models/          24 Mongoose models
├── services/        domain + externalData/ + caseStatusProviders/ + causeListAdapters/
├── jobs/            scheduler.js (node-cron), caseStatusSync.js
├── utils/           constants, validators, seed, generateToken, ApiError
├── tests/           Jest + mongodb-memory-server + supertest
└── uploads/         multer destination (gitignored content)
```

**Deviations:** `ecourtsService.js` is a compatibility shim over `caseStatusService` (no scrape). Cause-list “adapters” exist but `EXTRACTORS` is empty — every court is link-out or calendar-manual. Two role middlewares (`roles.js` for staff vs client-portal; `roleCheck.js` for admin-only deletes / rate-table writes). Invoice, time, expense, task, esign, research, and rate-table modules were added incrementally after the original case/client/draft core.

---

## 1.6 Frontend architecture

### Routing

Defined in `client/src/App.jsx`. Pages are `React.lazy` + `Suspense`.

| Path | Guard | Who |
| --- | --- | --- |
| `/login`, `/register` | Public (`AuthLayout`) | Anyone |
| `/sign/:token` | Public | E-sign recipient (token, not JWT) |
| `/portal`, `/portal/cases/:id` | `PortalRoute` — authenticated **and** `role === 'client'` | Client portal |
| `/` Dashboard | `ProtectedRoute` — authenticated **and not** client | Staff |
| `/cases` | Staff | Matters + court-fee calculator tab |
| `/clients` | Staff | |
| `/drafts` | Staff | |
| `/research`, `/research/saved`, `/research/statutes` | Staff | |
| `/judgments` | Staff | Redirects to `/research` |
| `/registry` | Staff | |
| `/rate-tables` | Staff (writes admin-only on server) | |
| `/itr`, `/gst` | Staff | |
| `/documents` | Staff | |
| `/calendar` | Staff | Hearings + ITR/GST dates |
| `/cause-list` | Staff | |
| `/limitations` | Staff | Not in sidebar; linked from dashboard |
| `/reports` | Staff | |
| `/delegations` | Staff | Nav label “Juniors” |
| `*` | — | `Navigate` to `/` |

`ProtectedRoute` sends `role === 'client'` to `/portal`. `PortalRoute` sends staff to `/`. Token + user snapshot live in `localStorage` (`ams_token`, `ams_user`); `AuthProvider` rehydrates via `GET /auth/me`.

Sidebar `NAV_ITEMS` (`utils/nav.js`) is grouped: primary (Dashboard, My Cases, Hearings, Clients) vs Practice / Compliance / Insights. Mobile uses those four plus a **More** sheet — a response to the growing module list, not decoration.

### State management

No Redux/Zustand. Three React contexts:

- **`AuthContext`** — session.
- **`AppContext`** — toasts, which global modals are open (new case/client/draft/hearing, command palette, shortcuts), and `dataVersion` for refetch.
- **`TimerContext`** — running `TimeEntry` (top-bar `TimerWidget`).

Data fetching is **hooks-per-resource** (`useCases`, `useClients`, …) on top of `useAsyncResource`, which calls the matching `services/*.js` Axios helper. That is enough at this scale: lists are firm-sized, not marketplace-sized; cache invalidation is “bump a counter.” A heavier store would add boilerplate without solving the real cost (unpaginated `GET /cases`).

### Component reuse

Shared primitives are used across modules on purpose:

- **`Panel`** — titled card with optional spotlight and `layoutId` morphs.
- **`StatusBadge` / `StatusPill`** — status colour language (limitation red is reserved for malpractice-risk dates).
- **`Modal` + `ConfirmDialog`** — create/edit/delete.
- **`ToastStack`** — success/error feedback after mutations.
- **`KanbanBoard`** (`@dnd-kit`) — Cases by status; Registry / ITR / GST by stage.
- **`ListItem`, `DataTable`/`CaseTable`, `Tabs`, `EmptyState`, `ViewToggle`** — same list/board/table pattern on every tracker.

Building these once kept ITR, GST, and Registry from diverging visually when they were added as later modules.

### Motion system

`client/src/utils/motion.js` exports shared tokens (`EASE`, `DURATION`, `SPRING`, `LAYOUT_TRANSITION`, Recharts duration). `App` wraps the tree in Framer Motion `MotionConfig reducedMotion="user"`. Components that animate (`ToastStack`, `Sidebar` indicator, `MobileBottomNav`, `MoreNavSheet`, `Panel` layoutIds, charts) call `usePrefersReducedMotion()` and either skip springs or set `isAnimationActive: false`. Motion is treated as a consistency layer (shared easing, respect OS setting), not per-page decoration.

---

## 1.7 Backend architecture

### Layering

Convention used throughout:

1. **`routes/`** — HTTP verbs, `express-validator` rule arrays, `validate`.
2. **`middleware/`** — auth, staff/client, admin `roleCheck`, error mapping.
3. **`controllers/`** — parse request, call models/services, shape `{ success, data }`.
4. **`services/`** — anything that is not CRUD: stamp duty, GSTIN, case-status providers, PDF proxy, invoices, cron helpers.
5. **`models/`** — schema only.

`asyncHandler` + `ApiError` + `errorHandler` (Mongoose `ValidationError` → 422, duplicate key → 409, `err.code` / `err.details` passed through for `NotConfiguredError`).

### Annotated example: Registry

Files:

- `server/routes/registryRoutes.js`
- `server/controllers/registryController.js`
- `server/models/RegistryItem.js`
- `server/services/stampDutyService.js` + `rateTableService.js`
- `client/src/services/registryService.js` → `useRegistryItems` → `RegistryPage.jsx`

`POST /api/v1/registry` (after `auth` + `requireStaff`): `registryCreateRules` → `validate` → `create` loads `Client`, inserts `RegistryItem` with `defaultChecklist()` and stage default `Docs prepared`. `PATCH /:id/stage` advances along `REGISTRY_STAGES` (`Docs prepared` → `Submitted` → `Registered`) and writes `ActivityLog`. `POST /calculate-stamp-duty` does **not** touch a registry doc; it reads the `stampDuty` `RateTable` and returns a calculation. The React page uses the same `KanbanBoard` as cases, with checklist toggles hitting `PATCH /:id/checklist`.

### Swappable-provider pattern

Used in three families:

| Family | Selector env | Modules | Contract |
| --- | --- | --- | --- |
| Case status | `CASE_STATUS_PROVIDER` = `manual` \| `napix` \| `vendor` (default **manual**) | `services/caseStatusProviders/*` | `{ name, label, automated, isConfigured(), fetchCaseStatus(cnr) }` → `{ cnrNumber, status, nextHearingDate, lastHearingOutcome, court, stage, fetchedAt, source }` |
| KYC / registry lookups | `GSTIN_*`, `MCA_*`, `UDYAM_*`, `IFSC_PROVIDER` | `services/externalData/{gstin,mca,udyam,ifsc}Service.js` | Local format/checksum first; live fields only if provider+key+base set |
| Research / judgments | `JUDGMENT_*`, `RESEARCH_*` | `commercialJudgmentProvider.js`, `commercialResearchProvider.js` | Search/metadata/citator; HTTP paths are **placeholders** until a licence exists |

**`NotConfiguredError`:** `code: 'NOT_CONFIGURED'`, `statusCode: 503`. Case-status wraps it in `caseStatusService.fetchCaseStatus` and returns `{ needsManual: true, message }` so the UI shows the manual sync form instead of pretending a fetch worked. GSTIN/MCA/Udyam throw after a valid checksum so the client can show “format OK, live name/status not licensed.” IFSC with `razorpay` never takes this path.

**Why the extra abstraction:** NIC does not offer an anonymous eCourts REST API; GST/MCA public search is CAPTCHA-gated; commercial judgment APIs require publisher licences. Hardcoding one HTTP client into `caseController` would force a rewrite at the first vendor change. Controllers and React only speak the mapped DTO. See `docs/napix-setup.md` and `docs/external-data-setup.md`.

### Auth and security

- **Passwords:** `User` virtual `password` → `bcrypt.hash(..., 10)` in `pre('save')`; `passwordHash` is `select: false`; `comparePassword` on login. Minimum 8 characters (schema + `registerRules`).
- **JWT:** `generateToken` signs `{ id, role, email }` with `JWT_SECRET`, expiry `JWT_EXPIRES_IN` (default `7d`). `auth` middleware reads `Authorization: Bearer`, verifies, loads `User`.
- **Roles:** `STAFF_ROLES` = `admin`, `advocate`, `paralegal`. `client` is portal-only. `requireStaff` on almost every `/api/v1/*` mount; `/api/v1/portal` uses `requireClient` (must have `linkedClient`). `roleCheck('admin')` for deleting clients and updating rate tables.
- **Client-portal data boundary (server, not just CSS):** `portalController` always filters `Case.find({ client: req.user.linkedClient })`, `DocumentFile.find({ client, sharedWithClient: true })`, and `caseById` uses `findOne({ _id, client: linkedClient })`. Field whitelist `PORTAL_CASE_FIELDS` omits notes, order sheet, opposing party internals. Staff routes are unreachable with a client JWT (`requireStaff` → 403).
- **HTTP hardening:** `helmet` (CORP `cross-origin` so `/uploads` can load in the SPA), CORS locked to `CLIENT_URL`, JSON body `2mb`. Public e-sign routes are tokenised (`/api/v1/esign/public/:token`) and sit **outside** JWT.
- **Rate-limiting:** **not implemented.** There is no `express-rate-limit` (or similar) on `/auth/login` or elsewhere. Login is only gated by bcrypt + 401 on bad credentials. That is a real gap if the API is exposed to the internet.
- **Uploads:** multer to `UPLOAD_DIR`; files served statically. No virus scan, no object-store.

E-sign is explicitly **not** IT Act certified DSA (`esignController` disclaimer); it stores a canvas image + IP.

---

## 1.8 Key architectural decisions and trade-offs

| Decision | Why | Trade-off |
| --- | --- | --- |
| Vanilla REST (`/api/v1`) over GraphQL | One client, predictable resources, Express-validator per route, faster to ship with this team | Over-fetching on case detail (case + hearings + tasks assembled in `toCaseDetail`); revisit if a second client or large roster makes payload cost real |
| MongoDB / Mongoose over SQL | Modules (ITR, GST, Registry, research) were added incrementally; Mixed `RateTable.rates` and nested checklists/order sheets fit documents | No real FKs: deleting a case pulls `linkedCases` and deletes hearings/tasks, but other collections can dangle; integrity is application-level |
| Swappable providers + fail-clearly | Legal/compliance: do not scrape CAPTCHA portals; ship manual workflows | Extra files and placeholder HTTP mappings that must be confirmed against vendor docs before go-live |
| Context + resource hooks, no Redux | Firm-scale lists; `dataVersion` is a simple invalidation bus | Easy to forget `bumpData`; no normalised cache; command palette re-fetches all cases/clients/drafts on open |
| Local-disk uploads | Zero infra for a single-firm demo | Not multi-instance safe; no CDN; files die with the VM |
| In-app notifications always; WhatsApp optional | Cron can still create `Notification` rows at 07:15 / 08:00 IST without Twilio | Users must be in the app to see reminders until Twilio is configured |
| Invoice engine on the server, time/expenses in the case modal | Billing data model is complete (`Invoice`, `TimeEntry`, `Expense`, Razorpay boundary) | **No `invoiceService.js` and no Invoices page** in the client — reports read invoices, but staff cannot generate/confirm invoices from the UI today |
| Kanban + table via `useViewMode` | Same mental model for cases and compliance trackers | All cards render client-side; no virtualisation |
| Two-tier mobile nav | Sidebar grew past a 5-tab bar (research, GST, ITR, registry, reports, …) | Limitations and `/judgments` are easy to miss (limitations is dashboard-linked only) |
| Templated “AI” drafts (`draftGenerationService.fromFacts`) | Same route contract for a future LLM swap | Output is a stuffed template, not a model; naming can oversell the feature |
| Jest + in-memory Mongo for providers | Provider mapping and NotConfigured paths are unit-tested without live keys | Does not prove NAPIX’s real JSON shape |

---

## 1.9 Scaffolded vs fully live

Checked against `server/.env.example`, the current `server/.env` (no provider keys), and `isConfigured()` implementations. “Live” means a staff user can complete the workflow with data in MongoDB (or a public API) **without** extra credentials.

| Feature | Status | Evidence |
| --- | --- | --- |
| Auth register/login/`/me`, staff vs portal | **Live** | `authController`, bcrypt, JWT |
| Dashboard stats, activity, command palette | **Live** | `dashboardController`, `ActivityLog` |
| Cases / clients CRUD, conflict check, kanban | **Live** | `caseController`, `clientController` |
| Hearings, calendar (hearings + ITR/GST due dates) | **Live** | `hearingController`, `calendarController` |
| Cause list for a date | **Live from own hearings**; official PDF extract **off** | `causeListController` groups `Hearing`; `EXTRACTORS = {}` |
| Manual case-status + “Open on eCourts” | **Live** | default `CASE_STATUS_PROVIDER=manual` |
| NAPIX / vendor auto-sync + 07:00 cron | **Scaffolded** | `napixProvider` / `vendorProvider` throw `NotConfiguredError`; cron skips if not `automated` |
| Drafts (templates + templated “AI”) | **Live** | `draftGenerationService` — not an LLM |
| Registry checklist, stages, stamp duty calc | **Live** (rates from `RateTable`) | `registryController` |
| Rate tables (stamp duty, court fee, income tax) | **Live**; writes **admin-only** | `rateTableRoutes` + `roleCheck('admin')` |
| ITR / GST trackers, calculators, checklists | **Live** | filings in Mongo; not the income-tax/GST **portals** |
| IFSC bank lookup on client form | **Live** | Razorpay public IFSC, default provider |
| GSTIN live legal name / status | **Checksum live; vendor lookup scaffolded** | `gstinService` |
| MCA CIN / Udyam verify | **Format check live; lookup scaffolded** | `mcaService`, `udyamService` |
| Documents upload, share-with-client toggle | **Live** (local disk) | `documentController` |
| Lightweight e-sign (canvas + token URL) | **Live as capture-only**; not licensed eSign | disclaimer in `esignController` |
| Client portal | **Live** | `portalController` filters |
| Research: official portal link-out, saved folders, statutes, search history | **Live** | `judgmentSearchService` official URLs; `StatuteReference` |
| In-app PDF reader / highlights | **Gated per court** (`judgmentPdfAccess.verified`) | `judgmentDocumentService` |
| Commercial judgment + research metadata / citator | **Scaffolded** | `JUDGMENT_*` / `RESEARCH_*` unset |
| Time tracker + case expenses | **Live** | `TimerContext`, `CaseDetailModal` expenses tab |
| Invoice generate / preview / payment link | **API live; UI missing** | `invoiceRoutes` exist; no client page/service |
| Razorpay payment links | **Scaffolded** | `paymentService.isConfigured()` false |
| In-app notification bell + limitation cron | **Live** | `Notification` + `jobs/scheduler.js` |
| Twilio WhatsApp hearing reminders / case message | **Scaffolded** | `notificationService.isConfigured()`; cron returns `skipped: not_configured` |
| Reports (charts) | **Live** on whatever is in Mongo | `reportController` |
| Delegations | **Live** | `delegationController` |
| Limitations page | **Live** | computed from `Case.limitationDate` |
| PWA / offline write queue | **Live** in the client | `offlineQueue.js`, `sw.js` |
| Auth rate-limiting | **Not built** | no middleware |

Cron (`Asia/Kolkata`): limitation check 07:15, hearing reminders 08:00 (no-op without Twilio), overdue invoices 06:30, case-status sync 07:00 (no-op on manual provider). Disabled when `DISABLE_CRON=1` or `NODE_ENV=test`.
