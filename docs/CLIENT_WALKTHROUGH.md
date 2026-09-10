# LegalHelp — client walkthrough

A plain-language tour for a law-firm owner or advocate. You can read this as a script, or lift each module into a slide.

---

## 1. The problem

Running a practice from spreadsheets, paper files, WhatsApp forwards, and memory has a quiet cost. Hearing dates live in one place, drafts in another, and the property-registration file in a third — so a limitation period or a GST due date is easy to miss until it is urgent. Juniors cannot see what was already promised to the client, and the client cannot see anything unless someone remembers to message them.

That is not a technology failure. It is what happens when the work is real and the tools were never designed as one system.

---

## 2. The solution, in one paragraph

LegalHelp is a private web app for your firm: a single place to keep cases, clients, hearing dates, drafts, property registrations, tax filings, documents, and research notes — with a simple login for clients who should only see *their* matters. Your team uses it in the browser. A secure server stores the records. Court websites, GST lookups, and WhatsApp stay optional add-ons: the practice runs today with manual updates, and automated feeds can be switched on later without starting over.

---

## 3. Guided tour, module by module

Order follows how a firm actually works — the board, then matters and dates, then people and paper, then research and compliance, then money and reporting.

### Dashboard

**What it does.** The home screen greets you by name, shows today’s hearings, and six numbers: total cases, hearings this week, pending drafts, registry work in progress, ITR due this month, GST returns still open. Lower on the page: limitation alerts, a snapshot of activity, and shortcuts to start a case, add a client, or upload a file.

**Pain it solves.** You should not need to open five spreadsheets to answer “what is on fire this morning?”

**Scenario.** Monday 9:15. You see two hearings today, one draft still marked pending, and a limitation badge on an appeal window. You tap the limitation row instead of discovering it in the physical file at 4 p.m.

---

### Cases (“My Cases”)

**What it does.** Every matter has a title, case number, court, client, status (Pending / Active / Order reserved / Closed), next hearing, CNR, opposing party, and an order-sheet timeline. You can view a table, a board you drag between statuses, or open a case for tasks, expenses, and research links. Creating a case checks for a possible conflict of interest (same name or opposing party already on file) and warns you — it does not silently block filing. If you enter a next-hearing date, a hearing is created automatically. Optional task checklists can be copied from a template (for example a civil-suit opening list).

**Pain it solves.** Status living only in a junior’s notebook; no shared picture of what is active versus reserved versus closed.

**Scenario.** You file a cheque-bounce complaint. You pick the client, court, and type, optionally attach a task template, and save. The matter appears on the board under Pending. A week later you drag it to Active after notice is issued — the whole team sees the same status.

---

### Hearings and calendar

**What it does.** Hearings have date, time, court, bench, and status (Ready / Passed Over / Adjourned). The calendar shows hearings together with ITR and GST due dates, in a list or a month grid.

**Pain it solves.** Court dates in one diary, tax due dates in another, and “who is appearing tomorrow?” answered by a WhatsApp poll.

**Scenario.** You add Friday 10:30 before Delhi HC on a matter. It shows on the calendar and on the dashboard’s “hearings this week.” A junior opening the same calendar does not need to ask you.

---

### Cause list

**What it does.** For a chosen date, LegalHelp groups *your* hearings by court — your cause list for the day, not a scrape of the entire court. Where a court publishes an official list (Delhi HC, Supreme Court, NCLT), there is a button to open that page in a new tab. Automatic extraction of those PDFs is **not** turned on.

**Pain it solves.** Mixing “what is listed in court” with “what we are actually appearing in,” and wasting time rebuilding the day’s board from memory.

**Scenario.** Tomorrow you have three district-court matters and one Delhi HC. Cause list shows them grouped. You still open the official Delhi HC site for item numbers; you do not pretend the app downloaded the court’s PDF for you.

---

### Limitation alerts

**What it does.** Cases can carry a limitation date and a short description (for example “30-day appeal”). A dedicated screen lists approaching and passed dates. Red badges are reserved for this risk — they are not used for ordinary scheduling. The dashboard also surfaces them.

**Pain it solves.** A missed limitation is not a scheduling inconvenience; it can be malpractice.

**Scenario.** An adverse order was uploaded last month. You recorded the appeal deadline on the case. Twelve days out, the limitation list and dashboard both show it in red. You brief the client the same day instead of the day after the window closed.

*(This screen is reached from the dashboard, not the main sidebar.)*

---

### Clients

**What it does.** Name, phone, email, address, GSTIN, company CIN, Udyam number, and bank IFSC. Saving a new client can warn if the name already looks like someone on the other side of an existing matter. Bank IFSC lookup is live (public bank directory): type a valid IFSC and the branch fields fill in. GSTIN / company / Udyam *live* name-and-status checks wait on licensed data sources; the app still stores the numbers you type and checks that a GSTIN checksum looks valid.

You can invite a client to a **portal login** so they see only their own cases and files you have marked as shared.

**Pain it solves.** Client details scattered across letterheads, GST certificates, and chat; no warning when you nearly take the other side of an existing brief.

**Scenario.** A company walks in with a GSTIN and CIN. You enter both. IFSC fills the bank. You invite accounts@theirfirm.in to the portal with a password you share by a channel you already trust. They will never see another client’s folder.

---

### Documents

**What it does.** Files sit in per-client folders on the firm’s server. You upload from the documents screen or the dashboard. Each file can be toggled **shared with client** — only then does it appear in the portal.

**Pain it solves.** “Please resend the vakalatnama” on WhatsApp, and no record of what the client was actually given.

**Scenario.** You upload the signed vakalatnama, leave it unshared while you check the scan, then tick “shared with client.” The client sees it on their portal home the next time they log in. Other clients do not.

---

### Drafts

**What it does.** Starting points for notices, bail applications, affidavits, vakalatnama, written statements, and common deeds. You fill a short form and get editable text. There is also a “from facts” generator that produces a structured draft for counsel to rewrite — it is **not** a substitute for your judgment, and it is not a live AI subscription unless you later plug one in.

**Pain it solves.** Rewriting the same notice from a Word file on someone’s laptop; drafts with no link to the matter.

**Scenario.** A client needs a legal notice this afternoon. You pick the Legal notice template, fill sender, recipient, and facts, generate, edit two paragraphs, mark it Reviewed, and keep it linked to the case.

---

### Legal research (judgments and statutes)

**What it does.** Search builds links to **official court judgment portals** (and opens them in a new tab). The app does not bypass CAPTCHA or copy gated databases. You can save results into folders, attach a folder to a case, browse seeded statute sections (IPC, CrPC, and similar references stored in the system), and keep a short history of your own searches. If a court has been verified for direct public PDFs, you can read and highlight that PDF in the app; otherwise you use the court’s site.

Paid databases (headnotes, citation graphs, full-text commercial search) are **off** until the firm has a licence. The screens already say so.

**Pain it solves.** Research living in random browser tabs with no link back to the brief.

**Scenario.** You search a party name, open the High Court portal, save two useful judgments into a folder named for the matter, and open that folder from the case itself the night before hearing.

---

### Registry (property)

**What it does.** For a sale, gift, lease, or mortgage: a deed starting template, a document checklist (title, ID, PAN, tax receipt, encumbrance, NOC), stamp-duty calculation from your firm’s rate table, and a three-stage tracker — Docs prepared → Submitted → Registered.

**Pain it solves.** The gap between “draft is ready” and “registered at the office,” where checklists live on paper and stamp-duty maths live in someone’s head.

**Scenario.** You are handling a Delhi residential sale. You create a registry item, tick documents as they arrive, run stamp duty on the consideration, and move the card from Docs prepared to Submitted the day it goes to the registrar — so nothing sits forgotten after the deed was printed.

---

### ITR

**What it does.** Per-client income-tax return trackers (ITR-1 through ITR-4) with stages (docs pending through processed), due dates, a document checklist (Form 16, 26AS, and so on), and a tax calculator using the firm’s rate table. The board shows where each filing sits.

**Pain it solves.** Tax work treated as a side WhatsApp with the CA, invisible to the advocate who owns the client relationship.

**Scenario.** Meena Enterprises’ ITR-3 is in “Computation in progress” with a due date this month. It appears on the dashboard and the calendar. You assign it, tick AIS received, and move the stage when it is filed — without asking three people “is it done?”

---

### GST

**What it does.** Track GSTR-1, GSTR-3B, and GSTR-9 by period, with stages (data pending → reconciliation → filed → acknowledged), checklists, and a liability calculator. If a licensed GSTIN check is later enabled, cancelled registrations can be flagged; today the number is stored and format-checked.

**Pain it solves.** Return due dates that only exist in the GST portal login of whoever last filed.

**Scenario.** A trader’s GSTR-3B is stuck on reconciliation because of a GSTR-2B mismatch. The card stays visible on the GST board until acknowledged, instead of disappearing into a chat thread.

---

### Rate tables

**What it does.** Firm-maintained figures for stamp duty, court fees, and income-tax slabs, with a “last updated” note. Only an **admin** login can change them. Calculators elsewhere in the app read these tables.

**Pain it solves.** Three people using three different PDFs of last year’s notification.

**Scenario.** After a gazette change, the partner updates stamp-duty rates once. The next registry calculation uses the new figures, with a freshness note on the screen.

---

### Juniors (delegations)

**What it does.** Hand a description (and optionally a case) from one staff member to another, with status Intimated or Completed.

**Pain it solves.** “I told Rahul in the corridor” with no trail.

**Scenario.** You delegate “file process fee and bring the receipt” on a matter. It stays on the Juniors list until marked Completed.

---

### Time, expenses, and billing

**What it does today.** A timer in the top bar records professional time against a case. On the case itself you log expenses (court fee, travel, stamp paper, and so on) as billable or not.

**What is built on the server but not yet a full screen.** Invoices can be generated from unbilled time and expenses, previewed, marked sent or paid, and (if Razorpay keys are added later) given a payment link. There is **not** yet a dedicated Invoices page in the app you click through day to day. Reports already chart paid versus outstanding invoice totals when those records exist.

**Pain it solves (partially).** Time and disbursements stop living only in a notebook. Collecting through a GST invoice and a payment link is the next product step, not a claim we make as finished UI.

**Scenario.** You start the timer when you begin a conference, stop it, add a courier expense on the case. That data is ready for billing. Generating the formal invoice is an API-complete workflow waiting for a billing screen.

---

### Reports

**What it does.** Charts for revenue by month (from invoices in the database), cases by status and court, win / loss / settled, and a simple workload view per staff member.

**Pain it solves.** Year-end “how did we do?” answered by reconstructing Excel.

**Scenario.** In a partners’ meeting you open Reports: closed vs active matters by court, outcomes, and who is carrying open tasks — without exporting anything.

---

### Client portal

**What it does.** A separate, simpler home: *your* cases, upcoming hearings, and documents the firm has shared. Clients cannot open staff tools, other clients’ files, or internal notes.

**Pain it solves.** Repeat “any update?” messages, and the risk of forwarding the wrong PDF in a group chat.

**Scenario.** Ravi logs in, sees his two cases and next dates, and downloads the shared order. He cannot see Meena Enterprises’ folder.

---

### Signing a document (e-sign)

**What it does.** Staff send a unique link. The recipient opens `/sign/…` without a firm login, draws a signature, and it is stored with a timestamp. The product **states clearly** this is a lightweight capture, not a government-certified digital signature under the IT Act. Where the law requires licensed e-sign, you still use a licensed provider.

**Pain it solves.** Getting a simple acknowledgement back without emailing unsigned PDFs in five directions — with honest limits.

**Scenario.** You send a process-server acknowledgement for a signature. The client signs on their phone. You still use a licensed e-sign product for a document that must meet statutory e-sign rules.

---

## 4. Security and trust

What is actually in the software today:

- **Passwords** are stored as one-way hashes (bcrypt), not as readable text. The app never shows the stored hash back to the browser.
- **Login sessions** use a signed token (JWT — a short encrypted ticket the browser sends with each request). If it is missing or invalid, the server refuses the request.
- **Roles** are enforced on the server. A client login cannot call staff APIs. Portal queries always include “only this client’s id,” so hiding a menu is not the only protection.
- **Shared documents** require an explicit staff toggle. Unshared files do not appear in the portal.
- **Browser security headers** and a lock that only allows the configured web app to call the API (CORS).
- **Conflict warnings** when a new case or client looks like a clash — warning, not a legal opinion.

What we do **not** claim:

- No ISO, SOC 2, or Bar-council certification is asserted here.
- Production should be served over **HTTPS** (the usual padlock). The development setup uses local HTTP; that is not a production posture.
- Login is not currently rate-limited against password-guessing; that should be added before a public internet deployment.
- Files sit on the firm’s server disk, not a separately audited document vault.
- WhatsApp and payment collection stay off until those accounts are configured.

Trust is “sensible defaults for a private firm tool,” not a guarantee against every attack.

---

## 5. Ready today vs on the roadmap

| You can use now | Waiting on credentials, licence, or a small product pass |
| --- | --- |
| Cases, clients, hearings, calendar, drafts, registry, ITR/GST trackers, documents, portal, reports, delegations, limitations, research link-out and saved folders, time and expenses, in-app alerts | Automated court status from NAPIX / a licensed vendor (until then: update status in a few taps after you check the official portal) |
| Bank IFSC auto-fill | Live GSTIN legal name / cancelled status, MCA company master, Udyam verify (licensed KYC vendors; government sites are CAPTCHA-gated and are not scraped) |
| Stamp duty / court fee / tax calculators from your rate tables | Commercial judgment databases (Indian Kanoon Pro / SCC / Manupatra metadata) after a publisher licence |
| Lightweight signature capture with a legal disclaimer | Certified e-sign (e.g. a licensed Indian provider) |
| In-app hearing and limitation notifications | WhatsApp / SMS reminders (Twilio). There is no separate email-mailer in the product today |
| Invoice **data model** on the server | A full Invoices screen in the app; Razorpay payment links once keys are added |

**Court status in practice.** Automated sync is built and ready to switch on. It activates once the firm completes official government API registration (NAPIX / API Setu) or contracts a licensed case-status vendor. Approval is not guaranteed and timing is set by NIC / the vendor, not by this app — often weeks to months. Until then, you record what you saw on the court’s own site; the case keeps a “last checked” time so stale files are visible.

---

## 6. A simple picture of how it fits together

```mermaid
flowchart TD
  You["Your browser<br/>the LegalHelp screens"]
  Server["Secure server<br/>your firm’s application"]
  Records["Database<br/>cases, clients, dates, files metadata"]
  Files["Document files<br/>on the firm’s server"]

  You -->|"Sign in, then work as usual"| Server
  Server --> Records
  Server --> Files

  Courts["Official court and tax websites<br/>you already use"]
  Optional["Optional add-ons<br/>court-status API, GSTIN check,<br/>WhatsApp, payment links"]

  You -.->|"Open in a new tab when you need the source"| Courts
  Server -.->|"Switched off until the firm configures them"| Optional
```

You work in the browser. The server keeps the firm’s records. Court websites remain the official source. Extra pipes (government APIs, WhatsApp, payments) stay dark until you choose to switch them on — the practice does not depend on them to function.
