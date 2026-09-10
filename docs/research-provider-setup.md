# Research data provider (Tier 2)

LegalHelp’s Research module has two tiers:

| Tier | What it does | When it is on |
|------|----------------|---------------|
| **1 — Free / open** | Official court portal link-outs, in-app PDF for *verified* public judgment files, search history, bookmarks, personal annotations, citation formatting from known fields, a small curated statute list | Always |
| **2 — Licensed** | Cross-court full-text search with relevance ranking, publisher headnotes, automatic “cites / cited by” graphs, structured acts-and-sections tags | Only after a **licensing agreement** and the env vars below |

Headnotes, citator graphs, and curated case summaries are **not** something you can extract from raw court PDFs. Courts publish judgment text. The structured layer is what Manupatra, SCC Online, and Indian Kanoon Pro sell. This file is the integration checklist for that layer — not a scrape recipe.

Do **not** scrape those products. Do **not** invent placeholder citator data in the UI. Until the provider is configured, the app shows an honest “Available with a research data subscription” state.

## Environment

```
RESEARCH_PROVIDER=          # vendor slug, e.g. manupatra | scc | indiankanoon
RESEARCH_API_KEY=
RESEARCH_BASE_URL=
```

All three must be set. The scaffold lives in `server/services/externalData/commercialResearchProvider.js` and throws `NotConfiguredError` (`code: NOT_CONFIGURED`, HTTP 503) until they are.

This is **separate** from `JUDGMENT_PROVIDER` / `JUDGMENT_API_KEY` / `JUDGMENT_BASE_URL`, which only add licensed full-text *search hits* (PDF URLs) to the existing judgment search. A single vendor may eventually serve both; keep the env blocks distinct until the contract says otherwise.

## Unified interface (confirm against vendor docs)

The service exposes:

- `search(query, filters)` — structured query: courts, date range, judge, acts/sections, party, case type
- `getMetadata(caseId)` — citation strings, headnote, acts referred
- `getCitedBy(caseId)` — later cases citing this judgment
- `getCites(caseId)` — cases this judgment cites

HTTP paths currently used as **placeholders**:

| Method | Placeholder path | Purpose |
|--------|------------------|---------|
| GET | `{BASE}/search?q=&court=&dateFrom=&dateTo=&judge=&actsCited=&party=&caseType=` | Search |
| GET | `{BASE}/cases/{id}` | Metadata |
| GET | `{BASE}/cases/{id}/cited-by` | Citator: cited by |
| GET | `{BASE}/cases/{id}/cites` | Citator: cites |

Auth header: `Authorization: Bearer {RESEARCH_API_KEY}` (same licensed-GET helper as GSTIN/MCA). If the vendor uses a different header, query param, or HMAC scheme, change **only** this service (or `http.js` if the change is shared).

JSON field names (`title`, `headnote`, `citation`, `actsCited`, `id`, …) are likewise aliases, not a guaranteed contract. Map the vendor’s documented fields in `mapCaseRow` and do not fill gaps with invented citations.

## Before go-live

1. Sign a licence. Confirm permitted use (in-app display, caching, number of seats).
2. Copy the vendor’s OpenAPI / PDF docs. Replace placeholder paths and field names in `commercialResearchProvider.js`.
3. Set the three env vars in the server environment (never in the client).
4. Hit `GET /api/v1/research/status` — `configured` should be `true`.
5. Run a search that the vendor is known to return; confirm headnotes and citator lists are **their** data, not empty objects treated as success.

Until step 5 succeeds, leave the vars unset so the UI stays in Tier 1.
