# LegalHelp — interview and technical-review prep

Model answers grounded in **this** repository (`advocate-management`). Prefer naming real files over textbook patterns. Each answer is meant to be spoken in about 30–60 seconds.

---

## Architecture and design decisions

### Why a swappable-provider pattern instead of hardcoding each external API?

Because the official sources are not anonymous REST APIs. `docs/napix-setup.md` states there is no public eCourts/NJDG REST API; GST and MCA public search are CAPTCHA-gated (`gstinService.js`, `mcaService.js`). If `caseController` called NAPIX HTTP directly, the first vendor change would rewrite controllers and the React sync UI. Instead `caseStatusProviders/index.js` selects `manual` | `napix` | `vendor` from `CASE_STATUS_PROVIDER`, and every provider implements `isConfigured()` plus `fetchCaseStatus(cnr)` returning the same DTO. `napixProvider.js` even comments that path/headers are placeholders until NIC docs are in hand. The UI already consumes `needsManual` from `caseStatusService.syncCase`.

### How is the client-portal data boundary actually enforced, not just hidden in the UI?

Two layers. `AuthContext.PortalRoute` sends non-`client` roles away from `/portal`, and `ProtectedRoute` sends `client` away from staff routes — that is UX. The real boundary is `app.js`: `/api/v1/portal` is `auth` + `requireClient` (role must be `client` **and** `linkedClient` must be set). `portalController` never accepts a client id from the query string; it uses `req.user.linkedClient` on every `Case.find`, `Hearing.find`, and `DocumentFile.find`. Documents also require `sharedWithClient: true`. `caseById` is `findOne({ _id, client: linkedClient })` so guessing another case ObjectId returns 404. Staff mounts use `requireStaff`, so a portal JWT cannot hit `/api/v1/cases`.

### Walk me through what happens when a user submits the New Case form, end to end.

`CaseFormModal` runs `validateFields` against the client copy of `caseRules`. For a create, it calls `POST /conflict-check` with the client name and opposing party; matches set `conflicts` and the button becomes “Proceed anyway” — it does not block. Then `createCase` in `caseService.js` `POST`s `/cases`. Axios (`api.js`) attaches `Authorization: Bearer` from `ams_token`. `app.js` runs `auth` (JWT → `User`) and `requireStaff`. `caseRoutes` runs `caseRules` + `validate` (422 with field errors). `caseController.create` loads the `Client`, `Case.create`s with `assignedTo` defaulting to the current user, pushes the id onto `client.linkedCases`, optionally `Hearing.create`s from `nextHearingDate`, optionally `Task.insertMany` from a `TaskTemplate`, writes `ActivityLog`, returns 201 populated. The modal `addToast('Case created')` and `bumpData()`; `useAsyncResource` refetches because `dataVersion` changed; `ToastStack` animates with `SPRING` unless `prefers-reduced-motion`.

### Why REST rather than GraphQL?

One SPA, resource-shaped screens, and `express-validator` per route. Case detail already composes hearings and tasks in `toCaseDetail` rather than making the client stitch three queries — so the classic GraphQL win (one round trip, pick fields) is partly done in the controller. The cost is over-fetch: `GET /cases` returns every matching document with no pagination. I would not introduce GraphQL until a second client or a real over-fetch problem showed up; I would paginate REST first.

### Why MongoDB?

ITR, GST, Registry, research, and rate tables landed as later modules with nested checklists, `orderSheet` arrays, and `RateTable.rates` as `Mixed`. That matched document growth better than migrating SQL schemas each pass. The trade-off is referential integrity: `Case` delete cleans hearings, tasks, and `Client.linkedCases`, but Mongo will not stop a dangling `TimeEntry` if someone bypasses the controller. We accepted application-level cleanup for speed of iteration.

### What does “fail clearly” mean for providers?

`NotConfiguredError` (`code: 'NOT_CONFIGURED'`, HTTP 503) in `caseStatusProviders/errors.js` and `externalData/errors.js`. `errorHandler` forwards `code` and `details`. For case status, `caseStatusService.fetchCaseStatus` **catches** `NotConfiguredError` and returns `{ needsManual: true, message }` so a 503 does not look like an outage. GSTIN still returns 503 after a valid checksum, with `details.checksumValid: true`, so `ClientFormModal` can show format-OK vs live-lookup-off. We never invent a legal name when the vendor is missing.

### Why is `ecourtsService.js` still in the tree?

It is a compatibility shim over `caseStatusService`. The comment says direct scraping is not enabled. Older routes (`/ecourts-refresh`) still exist on `caseRoutes` but call the same `syncStatus` handler. I would mention that as “we renamed the concept to providers without breaking the old path.”

### How do staff vs admin permissions work?

`requireStaff` is the coarse gate. Fine-grained `roleCheck('admin')` is used in two places I would name: `DELETE /clients/:id` and `PUT /rate-tables/:key`. Rate tables feed stamp duty and tax calculators, so writes are admin-only. Most other mutations are any staff role (`admin` | `advocate` | `paralegal`). That is coarser than a real firm IAM matrix.

---

## Scaling and performance

### What would break first at 10,000 cases instead of a seeded few dozen?

`caseController.getAll` is `Case.find(filter).populate(...).sort({ updatedAt: -1 })` with **no skip/limit**. `CasesPage` / `KanbanBoard` render the full array. `CommandPalette` on open does `Promise.all([getCases(), getClients(), getDrafts()])` — another full scan. Dashboard aggregations (`countDocuments`, sparklines) would get slower but would degrade more gracefully than the unpaginated list. Indexes exist (`caseNumber`, `client+court+status`, `cnrNumber`) but they do not help a query that returns everything.

### How would you paginate the case list?

Cursor or skip/limit on `GET /cases` (`page`, `limit`, default 50), return `{ data, meta: { total, page } }`. Keep filters as query params (`court`, `client`, `status`) — they already exist in `caseQueryRules`. Kanban is harder: either cap each column or switch kanban to aggregations `status → count` plus a column fetch. I would not paginate only the table and leave kanban unbounded.

### What’s your caching strategy for the judgment PDF proxy?

`judgmentDocumentService.js`: SHA-256 of the URL as filename under `JUDGMENT_PDF_CACHE_DIR` (default OS tmp). TTL default 1 hour (`JUDGMENT_PDF_CACHE_TTL_MS`). Per-host minimum interval default 1.5s so we do not hammer a court. Only HTTPS URLs on an allowlist, only if `judgmentPdfAccess.verified` is true for that court, magic-bytes must be `%PDF-`, max 25MB. Failed/HTML responses become `FetchFailedError` with `fallbackUrl` to the portal. This is a polite proxy, not a search scraper.

### Any other hot spots?

`GET /documents?grouped=true` loads all files then groups in memory. `reportController` loads six months of invoices into Node to bucket by month — fine until invoice volume is large; then `$group` in Mongo. Search history is capped at 50 per user (`HISTORY_CAP` in `researchController`) — that one is already bounded. Axios timeout is 20s; judgment fetch timeout is 20s.

### How does the client avoid refetch storms?

It does not have a normalised cache. `dataVersion` invalidates **every** `useAsyncResource` at once after a mutation. That is simple and wasteful: creating a case also refetches GST filings if that hook is mounted. At 10k cases I would replace bump-all with keyed invalidation (or React Query).

---

## Security

### How are passwords stored?

`User` schema: virtual `password` setter, `pre('validate')` enforces length ≥ 8, `pre('save')` `bcrypt.hash(plain, 10)` into `passwordHash` with `select: false`. Login uses `User.findOne({ email }).select('+passwordHash')` then `comparePassword`. Tokens are JWT (`jsonwebtoken`) with `id`, `role`, `email`, secret `JWT_SECRET`, expiry `JWT_EXPIRES_IN` (default 7d). `toSafeJSON` never returns the hash.

### How do you prevent one client-portal user from seeing another client’s documents?

Portal document query is `{ client: req.user.linkedClient, sharedWithClient: true }`. Staff must flip `sharedWithClient` on `DocumentFile` (`DocumentsPage` checkbox → `updateDocument`). ObjectIds for other clients never enter the filter. Static `/uploads` is a weaker spot: if someone learns a filename they might fetch the file URL without the portal filter — uploads are not per-user authorised at the static middleware. I would call that out as a follow-up (signed URLs or an authenticated download route).

### What’s your approach to rate-limiting and why?

Honest answer: **there isn’t one in this codebase.** `authRoutes` is `registerRules` / `loginRules` + `validate` only. I would add `express-rate-limit` on `POST /auth/login` and `/register` (and maybe `/esign/public/:token/sign`) before any internet exposure, because bcrypt does not stop credential stuffing. I would not pretend helmet replaces that. Helmet + CORS (`CLIENT_URL`) + JWT expiry are what we actually have.

### What about e-sign security?

`ESignRequest.token` is `crypto.randomBytes(24).toString('hex')`, unique index, 14-day `expiresAt`. Public routes are mounted *before* JWT in `app.js`. The controller disclaimer states it is not IT Act certified DSA. Signature image + IP are stored on the request and copied onto `DocumentFile.signatures`. Treat it as capture, not non-repudiation.

### XSS / injection?

Mongoose parameterisation for queries; `express-validator` on ids (`mongoId()`). Invoice HTML preview uses `escapeHtml` in `invoicePdfService`. React escapes by default. `helmet()` is on with CORP `cross-origin` so the SPA can load `/uploads`. I would not claim a full CSP audit.

---

## Trade-offs and things I would do differently

### What would you reconsider if starting over?

**Navigation.** The sidebar collected Dashboard, Cases, Calendar, Cause list, Documents, Delegations, Clients, Drafts, Research, Registry, Rate tables, ITR, GST, Reports. Mobile could not fit that, so we added `PRIMARY_TABS` + `MoreNavSheet`. Limitations still is not in `NAV_ITEMS` — only a dashboard link. I would design the two-tier nav (Practice / Compliance / Insights) from day one, and put Limitations next to Calendar.

**Billing UI.** We built `Invoice`, `invoiceController` (generate from unbilled `TimeEntry`/`Expense`, GSTIN warning, HTML preview, Razorpay boundary) but never `client/src/services/invoiceService.js` or an Invoices page. Time and expenses are in `TimerWidget` and `CaseDetailModal`. Starting over, billing would get a first-class route in the same pass as `TimeEntry`, or we would not expose Reports “revenue” until the UI could create invoices.

**Mongo integrity.** Flexible nested checklists were great for ITR/GST/Registry. I would still pick Mongo for this product, but I would add a single `assertClientOwned(doc, user)` helper used by every controller — ownership is implicit “all staff see all firm data,” which is fine for one firm and wrong for multi-tenant SaaS.

**Auth hardening.** Rate-limit and refresh tokens (7-day access JWT in `localStorage` is XSS-sensitive). HttpOnly cookies would be the production default.

**“AI” drafts.** `draftGenerationService.fromFacts` is a template. The `type` enum `ai-generated` oversells. I would name it “structured draft from facts” until an LLM is behind the same function signature (the comment already says to swap only that body).

**Cause lists.** `causeListAdapters/EXTRACTORS` is empty; the page is “our hearings grouped by court” plus link-outs. I would set that expectation in the nav label (“Today’s board”) so nobody demo-promises a scraped eCourts list.

**Duplicate role middleware.** `roles.js` and `roleCheck.js` overlap. I would keep one module.

**Unpaginated lists + bump-all refetch.** Fine for a demo firm; I would add pagination and React Query before the second real firm.

**Static upload exposure.** Authenticated download route instead of `express.static` for `/uploads`.

### Where did schema flexibility bite you?

`Client.linkedCases` duplicates `Case.client`. Create/delete have to update both (`create` pushes; `remove` `$pull`s). That is the classic Mongo “also store the reverse array” trap. A relational FK would have made `Client.linkedCases` unnecessary.

### Why keep placeholder HTTP mappings?

Interviewers sometimes hear “dead code.” The point of `napixProvider.js` is: one file to edit when the real spec arrives, with tests in `caseStatus.test.js` / `externalData.test.js` that already assert `NotConfiguredError`. Deleting it would mean re-deriving the DTO under time pressure during NIC onboarding.

---

## Product and domain reasoning

### Why build ITR and GST modules into a legal practice tool?

Indian firms in this codebase’s target (the demo is Sharma and Associates) often keep the same clients for company, property, and tax-adjacent work. `CalendarPage` already merges hearing dates with ITR/GST due dates so a missed GSTR-3B is the same class of operational failure as a missed listing. Stages and checklists copy the Registry pattern (`ITR_STAGES`, `GST_STAGES`) instead of pretending to be the income-tax or GST **portals**. Calculators read `RateTable` so the firm owns the gazette numbers. Domain reason: one client record, many compliance clocks — not “we built an accounting product.”

### Why the swappable-provider pattern specifically for eCourts rather than scraping?

Scraping `services.ecourts.gov.in` would mean solving CAPTCHAs and violating portal terms; `constants.js` documents district eCourts as CAPTCHA-gated with `supportsCnrQuery: false`. NAPIX / API Setu is the legitimate channel (`docs/napix-setup.md`). Until credentials exist, `manualProvider.fetchCaseStatus` throws `NotConfiguredError` with a message to record what you found on the official portal. `Case.orderSheet` still stores `source: 'manual' | 'ecourts'`. Daily cron `caseStatusSync.js` **skips** when the provider is not `automated` — it will not hammer the court site. Legitimacy is the product constraint; the abstraction is how we encoded it.

### Why not scrape Indian Kanoon / SCC / Manupatra?

Same reason: those are licensed products. `commercialJudgmentProvider.js` and `commercialResearchProvider.js` stay inert without `JUDGMENT_*` / `RESEARCH_*`. `ResearchPage` copy tells users official portals open in a new tab and that headnotes stay off until a subscription. `judgmentSearchService` builds official search URLs (`kind: 'official-search'`). In-app PDF is a second gate (`judgmentPdfAccess.verified`) after a human confirms a court’s public PDF pattern (`docs/judgment-pdf-verification.md`).

### Why warn on conflicts instead of hard-blocking a new case?

`conflictCheckService` is a heuristic (name / opposing party), not a conflicts opinion. `CaseFormModal` says matches “do not block filing — confirm before you proceed.” A hard block would be wrong for common names and for counsel who already ran a proper check. Product-wise it is a speed bump, not a compliance engine.

### Why a client portal at all?

Staff WhatsApp is how updates leak and how the wrong attachment ships. `User.role === 'client'` + `linkedClient` gives a dedicated `/portal` with a field whitelist (`PORTAL_CASE_FIELDS` — no internal notes/order-sheet dump). Invite is `POST /clients/:id/portal` (`createPortalUser`). Domain: the client is a first-class user of **their** slice, not a shared password to the firm app.

### Why keep stamp duty / court fee in-app instead of linking a government calculator?

`RateTable` with `lastUpdated` and `sourceNote` (`RateFreshness` on Registry / Cases) makes the firm responsible for gazette lag. `roleCheck('admin')` on updates. A government page can move or disagree with the notification the firm actually uses. The calculators (`stampDutyService`, `courtFeeService`, `incomeTaxService`) are deterministic functions over those tables — testable (`stampDuty.test.js`, `courtFee.test.js`, `incomeTax.test.js`).

### What is LegalHelp *not*?

Not a court filing gateway, not certified e-sign, not a full GSTN/IT portal, not a billed commercial citator, not multi-tenant SaaS (all staff see all cases). Saying those sentences in an interview is as useful as the architecture diagram.

---

## Quick file map (for a whiteboard)

| Topic | Point at |
| --- | --- |
| App shell / routes | `client/src/App.jsx`, `server/app.js` |
| Case create | `CaseFormModal.jsx`, `caseRoutes.js`, `caseController.js` |
| Providers | `server/services/caseStatusProviders/`, `server/services/externalData/` |
| Portal boundary | `middleware/roles.js`, `portalController.js` |
| Motion | `client/src/utils/motion.js`, `usePrefersReducedMotion.js` |
| Jobs | `server/jobs/scheduler.js` |
| Honest gaps | no auth rate-limit; no invoice UI; empty cause-list `EXTRACTORS`; Twilio/Razorpay/`NAPIX_*` unset in `.env` |
