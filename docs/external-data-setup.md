# External data lookups

LegalHelp only talks to **open public APIs** or **licensed verification vendors**. It does not solve CAPTCHAs, scrape MCA21 / the GST taxpayer search, or re-host court judgments.

Each lookup lives in its own file under `server/services/externalData/` and fails with a typed error (`NOT_CONFIGURED`, `NOT_FOUND`, `VALIDATION_ERROR`, `PROVIDER_ERROR`) instead of pretending to succeed.

## IFSC (works immediately)

Razorpay publishes a free, unauthenticated IFSC API.

```
IFSC_PROVIDER=razorpay
```

No key is required. `GET https://ifsc.razorpay.com/{CODE}` returns bank, branch, address, city, and state. The client form validates as you type (debounced).

To use a different provider later, set `IFSC_PROVIDER` to that vendor’s slug plus `IFSC_API_KEY` and `IFSC_BASE_URL`.

## GSTIN / MCA / Udyam — licensed vendors

The GST taxpayer search, MCA21, and the Udyam verification page are CAPTCHA-gated or otherwise not a documented public JSON API. LegalHelp does **not** call those portals.

Until credentials exist, the app still:

- checks GSTIN **format and checksum** locally
- checks CIN / Udyam **format** locally
- lets you save the client or invoice with whatever you typed
- shows a gray **Lookup not configured** badge instead of a fake “verified”

Set all three of `*_PROVIDER`, `*_API_KEY`, and `*_BASE_URL` after you have a contract. HTTP path and JSON field names in the service files are **placeholders** — edit only that service so it still returns the documented shape.

Vendor options change. Check current pricing and terms on the vendor’s site; this list is not an endorsement.

### GSTIN (legal name, Active / Cancelled, registration date)

Typical products sit inside a KYC / business-verification suite:

1. [Razorpay](https://razorpay.com/) — GSTIN validation in their KYC / GST APIs  
2. [Cashfree](https://www.cashfree.com/) — Verification Suite (GSTIN)  
3. [Surepass](https://surepass.io/) — GSTIN verification  

Also commonly offered by Karza and IDfy. Confirm whether you need organisation KYC before go-live.

```
GSTIN_PROVIDER=surepass
GSTIN_API_KEY=
GSTIN_BASE_URL=
```

### MCA company master (CIN)

MCA21’s own search is CAPTCHA-gated. Licensed company-master resellers include:

1. Surepass — MCA / CIN APIs  
2. Karza — company and director datasets  
3. Probe42 / Tofler — MCA master-data products  

```
MCA_PROVIDER=karza
MCA_API_KEY=
MCA_BASE_URL=
```

### Udyam (MSME)

Confirm the number on [udyamregistration.gov.in](https://udyamregistration.gov.in/Government-India/Ministry-MSME-Udyam-Registration.htm) when lookup is unconfigured. Licensed APIs (same KYC aggregators as GSTIN) include Surepass, Karza, and Signzy.

```
UDYAM_PROVIDER=surepass
UDYAM_API_KEY=
UDYAM_BASE_URL=
```

## Judgment search (official portals)

`judgmentSearchService` returns `{ title, court, date, pdfUrl }` rows that **open the court’s own page** in a new tab. Search is never scraped.

Per-court URLs live in `server/utils/constants.js` (`JUDGMENT_SEARCH_SOURCES`). Two independent gates:

- `verifiedAccessible` — unauthenticated structured **search**. Stays `false` for HTML form portals.
- `judgmentPdfAccess.verified` — unauthenticated **PDF file** once a direct URL is known. Also `false` until a manual check (see [judgment-pdf-verification.md](./judgment-pdf-verification.md)).

When that PDF flag is true **and** a result already has a direct public PDF URL, `GET /api/v1/judgments/document` proxies the file for in-app viewing and download. Unverified courts, or a fetch that does not return a real PDF, return `{ success: false, reason: "not_verified" | "fetch_failed", fallbackUrl }` so the UI opens the official portal instead.

For commercial **full-text** search across a large corpus, license Indian Kanoon, SCC Online, or Manupatra and set:

```
JUDGMENT_PROVIDER=indiankanoon
JUDGMENT_API_KEY=
JUDGMENT_BASE_URL=
```

`commercialJudgmentProvider.js` stays inactive until those are set. Do not scrape those sites.

## Research metadata (Tier 2 — licensed)

Headnotes, “cited by / cites” graphs, and structured act/section tags need a commercial research feed. Scaffold: `commercialResearchProvider.js`. Env: `RESEARCH_PROVIDER`, `RESEARCH_API_KEY`, `RESEARCH_BASE_URL`. Full checklist: [research-provider-setup.md](./research-provider-setup.md).

## Stamp duty / court fee / tax slabs (e-Gazette)

Gazette notifications are PDFs without a usable API. There is no fetcher. Admins update tables by hand at **Rate tables** (`/rate-tables`), with a required source note such as “Updated per Gazette notification dated …”. Calculators show `lastUpdated` and that note.

## Out of scope (on purpose)

- **PAN / Aadhaar / CIBIL** — needs a licensed KYC provider **and** an explicit consent flow; not in this pass.  
- **State land records** (Bhulekh, Bhoomi, Dharani, …) — too inconsistent to generalise; scope state-by-state if ever pursued.  
- Bulk download or re-hosting of judgments from court sites or commercial databases. The in-app PDF proxy is only for courts marked `judgmentPdfAccess.verified` after a manual public-PDF check; it is not a corpus mirror.
