# Judgment PDF verification

In-app viewing and “Download PDF” are **off for every court until someone confirms that court’s judgment files are public static PDFs**. Search stays link-out regardless: we never automate a CAPTCHA-gated search form.

Flipping `verified: true` is a manual, per-court decision. Do not infer it from “the court publishes judgments online.”

## What the two flags mean

| Flag | File | Meaning |
| --- | --- | --- |
| `verifiedAccessible` | `JUDGMENT_SEARCH_SOURCES` | Unauthenticated **search API** confirmed. Still false for HTML form portals. |
| `judgmentPdfAccess.verified` | same court entry | Unauthenticated **PDF file** confirmed. Independent of search. |

A court can have open PDFs and a gated search. That is the usual case. Only the PDF flag unlocks the proxy.

## How to mark a court `verified: true`

1. Open a **plain browser** (private/incognito window, no automation extension) on that court’s official judgment search.
2. Find a **sample judgment** using the court’s own UI. Complete any CAPTCHA yourself if the search asks for one — we will not automate that step.
3. Open the resulting document. Confirm it:
   - downloads or displays as a PDF,
   - with **no login prompt**,
   - and **no CAPTCHA on the file itself** (a CAPTCHA only on the search form is fine; a CAPTCHA or session check on the PDF URL is not).
4. Copy the PDF URL. If several samples share a stable shape, set `directLinkPattern` to a regex that matches that shape (and nothing else), for example:

   ```js
   directLinkPattern: '^https://main\\.sci\\.gov\\.in/supremecourt/.+\\.pdf$'
   ```

5. Confirm the hostname is already listed in `allowedHosts` for that court (add it if the files are served from a CDN or a different sub-domain than the search page).
6. Only then set `judgmentPdfAccess.verified: true` in `server/utils/constants.js`.
7. Restart the server. Search results that already carry a matching direct PDF URL will show **View judgment** and **Download PDF**. Everything else still opens the official portal.

To reverse: set `verified` back to `false`. The proxy will return `{ success: false, reason: "not_verified", fallbackUrl }` and the UI falls back to the portal link.

## What not to do

- Do not set `verified: true` because a URL *looks* like a PDF.
- Do not enable a court after fetching through a logged-in session or a cookie jar.
- Do not scrape the search results page to harvest PDF links.
- Do not add arbitrary hosts to `allowedHosts` “just in case.”

## Current status

Every court ships with `judgmentPdfAccess.verified: false`. None have been confirmed in a private window as part of this change. Enable courts one at a time after the steps above.
