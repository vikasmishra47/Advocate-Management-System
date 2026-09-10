# NAPIX / eCourts official API setup

LegalHelp does **not** scrape `services.ecourts.gov.in` or solve CAPTCHAs. Automated case-status updates are meant to come from an official channel once you have credentials.

## What NAPIX is

[NAPIX](https://napix.gov.in/) (National API Exchange), part of MeitY / NIC Digital India and closely related to [API Setu](https://apisetu.gov.in/), is the government API marketplace. eCourts / NJDG datasets that NIC publishes for authorised consumers are listed there after registration and approval — not as an anonymous public REST API.

Until those credentials exist, leave `CASE_STATUS_PROVIDER=manual` (the default). The app already works: advocates record what they found on the official portal, and **Open on eCourts** deep-links to the court search page.

## Registration

1. Create an account on NAPIX / API Setu as directed by NIC / Digital India.
2. Apply for the eCourts / case-status API that matches your use (CNR lookup, if offered).
3. Wait for approval. Access is not guaranteed and may require organisational KYC.

Exact application URLs and form names change; use the live NAPIX / API Setu portals rather than this file.

## Wiring credentials

In `server/.env`:

```
CASE_STATUS_PROVIDER=napix
NAPIX_API_KEY=your-approved-key
NAPIX_BASE_URL=https://example.napix.invalid
```

`napixProvider.js` reads only those two variables. If either is missing, the provider throws `NotConfiguredError` and the API/UI fall back to the manual-sync form — they will not pretend a live fetch succeeded.

## Request / response contract

**To be confirmed against NAPIX's actual documentation once access is granted.**

The scaffold in `server/services/caseStatusProviders/napixProvider.js` uses a conservative `GET {NAPIX_BASE_URL}/v1/case-status?cnr=…` with a Bearer token and maps common field names (`status`, `nextHearingDate`, `lastHearingOutcome`, `court`, `stage`). That path, auth header, and JSON shape are placeholders. When you have the official spec:

1. Edit **only** `napixProvider.js` so `fetchCaseStatus(cnrNumber)` still returns `{ cnrNumber, status, nextHearingDate, lastHearingOutcome, court, stage, fetchedAt, source: 'napix' }`.
2. Do not change controllers or the frontend — they already consume that shape via `caseStatusService`.

## Alternative: licensed vendor

If you license a commercial case-tracking feed instead of NAPIX:

```
CASE_STATUS_PROVIDER=vendor
VENDOR_NAME=YourVendor
VENDOR_API_KEY=
VENDOR_BASE_URL=
```

(`ECOURTS_API_KEY` / `ECOURTS_API_URL` are accepted as aliases.) Mapping lives in `vendorProvider.js` only.

## Scheduled sync

`server/jobs/caseStatusSync.js` runs daily via `node-cron`. Under `manual` (or an unconfigured automated provider) it **no-ops** with a log line. It only fetches when `CASE_STATUS_PROVIDER` is `napix` or `vendor` **and** credentials are present.
