# WeQuote Portal

One web app with two doors:

- **WeQuote team**: Sign in with Google (only `@wequote.com.au` accounts on the staff list).
- **Builders (clients)**: email + 6-digit code (same sign-in as the client portal).

Inside: **Projects** grouped by builder company > the people at that builder > their projects > trades, a
**trade page** (stage, gates, actions, Gmail quote status, RFQ log, activity), a **numbered action table**
(approval needed or not, what's missing, progress) and a **chat** on every project and trade.

| Folder | What |
|---|---|
| `portal/app/` | Static front end (no build step). The ONLY folder Cloudflare publishes. No data in it except fictional demo data. |
| `wequote-system/client-portal/backend/Code.gs` | Existing client-portal backend (client sign-in, client data). Routes `p.*` calls to Portal.gs. |
| `wequote-system/client-portal/backend/Portal.gs` | Portal backend: team sign-in, projects, actions, chat, Claude specialist, Gmail sync. |
| `wequote-system/client-portal/backend/Ops.gs` | `p.ops`: the team business tabs' data read live from the Operations Sheet (M8). |
| `wequote-system/client-portal/test/` | `node harness.js` (client portal, 30 tests), `node portal-test.js` (portal, 17 tests), `node make-portal-demo.js ../../../portal/app/demo-data.js` (rebuilds demo data from the real backend). |
| `portal/check_publish.py` | Safety check: fails if anything that looks like real contact data, real record IDs or keys is in `portal/app`. |

## Try it now (demo)

Open `portal/app/index.html` through any local web server (e.g. `python3 -m http.server` inside `portal/app`).
With `API_URL` empty in `config.js` it runs on fictional sample data. Team door: "Continue as team (demo)".
Builder door: any email, code `123456`.

## Who sees what

| | Team | Client |
|---|---|---|
| All builders and projects | Yes | Only their own company |
| Subbie names, prices, RFQ log, Gmail status | Yes | Never |
| Team chat (with Claude) | Yes | Never |
| Client chat | Yes | Yes (Claude drafts hidden until a person sends) |
| Actions | All | Only "Show to client = Y"; can approve only ones owned by Client |
| Claude | Ask, draft, apply proposals | No access |

## How Claude works here

- Team thread: "Ask Claude" sends the question plus the project snapshot to Claude (`claude-opus-5-5`, effort low).
  Claude can look up trade detail and chat history, and **proposes** changes (new action, update action,
  trade stage, client-visible update). Each proposal is an Apply / Dismiss card. Nothing changes until someone presses Apply.
- Client thread: "Draft reply" writes a draft into the composer. A person edits and sends it.
- Cost controls: daily cap (`PORTAL.DAILY_TOKEN_CAP`), plus set a monthly spend limit in the Anthropic Console.
- Subbie emails are never sent to Claude in full: Gmail sync only records dates, attachment names and a question flag.

## Gmail quote status

`syncMail()` runs every 10 minutes as the script owner (tam@). It finds threads whose **subject contains the
Package ID** (e.g. `WQ-2026-0001-PAINT`), so keep the package ID in every RFQ subject line. Per subbie thread it records:
RFQ sent, subbie replied, quote attached (PDF/Excel/Word), asked a question, forwarded to client (a later email from
WeQuote to that builder's people), last message and a link to open it in Gmail.

## Go-live steps (phase 1, no cost; Tam approves before anything goes public)

1. **Sheet**: paste `Code.gs`, `Portal.gs` and `Ops.gs` into the Operations Sheet's Apps Script project. Run `setup()` then
   `portalSetup()` (creates P_Actions, P_Chat, G_Mail, adds "Contact ID" to C_Jobs, starts the Gmail sync).
   Fill C_Jobs "Contact ID" with the builder person from the Contacts tab.
2. **Google sign-in**: Google Cloud console > APIs & Services > Credentials > Create OAuth client ID (Web).
   Authorised JavaScript origin: `https://portal.wequote.com.au`. Put the client ID in `Portal.gs` (`PORTAL.GOOGLE_CLIENT_ID`)
   and `portal/app/config.js` (`GOOGLE_CLIENT_ID`). Free.
3. **Deploy the backend**: Deploy > New deployment > Web app, execute as **me**, access **Anyone**. Copy the `/exec`
   URL into `portal/app/config.js` (`API_URL`).
4. **Cloudflare Pages** (free): connect the repo, build command `python3 portal/check_publish.py`, output directory
   `portal/app`. Custom domain `portal.wequote.com.au` (CNAME in VentraIP DNS). Never set the output to the repo root.
5. Optional extra lock: Cloudflare Access (free up to 50 users) is not needed for clients; the team door is already
   limited by Google sign-in.
6. Website: point the "Log in" button on wequote.com.au to `https://portal.wequote.com.au`.

Phase 2 (Claude on): add `ANTHROPIC_API_KEY` in Apps Script Project Settings > Script properties, set a spend limit,
and add the AI line to the privacy policy (client messages processed by Anthropic in the US, APP 8).

## Team tabs (V8)

The team side opens on **Summary** with a sidebar: Summary, Documents · Projects, Quotes, Schedule, Action items · Finance, Sales, Invoicing,
Expenses · Contacts, Customer support, Disputes & collections · Insights & strategy, Marketing, Social inbox, Milestones. Code: `portal/app/ops.js`
(Projects stays in `app.js`, Contacts is `portal/app/contacts.js`, Marketing + Social inbox are `portal/app/social.js`).

- DEMO: fictional sample data, saved in the browser only (`localStorage` key `wqp.ops.v1`).
- LIVE (built, M8): with `API_URL` set and a team sign-in, the tabs load the real business from the Operations Sheet
  through `p.ops` (`backend/Ops.gs`, team only, read-only). A green "Live" bar shows when it was read, with Refresh.
  | Portal | Sheet tabs |
  |---|---|
  | Summary, Projects, Schedule | C_Jobs + C_Packages + D_RFQ_Log (calls = Call 1/2 done) |
  | Quotes | C_Packages + D_RFQ_Log (quotes, days to respond) + E_Levelling (gaps, Recommend Y) |
  | Invoicing, Finance | F_Invoices; "to invoice" = delivered packages with no Invoice no. |
  | Expenses, Finance | F_Expenses (only https receipt links are shown) |
  | Sales | M_Leads + A_Builders past "Prospect" (plain prospects are only counted) |
  | Action items, Schedule | P_Actions; stage changes are written back with `p.action` op `update` |
  | Contacts | A_Builders, B_Subcontractors (Do not contact hidden), Contacts (unsubscribed hidden) |
  | Marketing | M_Traffic (weekly spend/results per platform; `portalSetup()` adds Impressions, Clicks, Likes, Paying clients), M_Campaigns, M_Content, M_Activity, plus M_Leads by source |
  | Social inbox | M_Social (new tab made by `portalSetup()`): one row per comment, DM or review |
  Sheet data is kept in memory only, never in `localStorage`. Your planner, comments, call notes, finance settings and
  milestones stay in this browser (`wqp.ops.live.v1`). Jobs, quotes, invoices, expenses, leads and contacts are still
  edited in the Sheet. Support and Disputes have no Sheet tab yet, so they start empty in live mode (flagged social questions and complaints are added to Support).
  Tests: `node test/portal-test.js` (backend) and `node test/ops-live-ui.js [shots dir]` (browser, needs Playwright).
- Planned write-back, later: each tab reads/writes its Operations Sheet tab through the Apps Script backend:
  Sales → A_Builders (pipeline stage), Quotes → D_RFQ_Log + E_Levelling, Invoicing → F_Invoices + Stripe,
  Expenses → F_Expenses + shared drive folder `F - Finance/Expenses/FYyyyy-yy/Qn/<category>` (Claude reads each bill),
  Support → P_Chat + website messages, Disputes → new P_Cases tab, Schedule/Actions → P_Actions, Milestones → new P_Milestones tab,
  Finance → F_Invoices (paid) + Stripe payouts + F_Expenses, forecast from the plan; Insights → C_Packages + F_TimeLog, Marketing → GA4, Search Console, LinkedIn exports.

### Marketing and Social inbox tabs

- **Marketing**: spend, impressions, clicks, CTR, cost per click, likes, opt-ins, quote requests, paying builders and cost per quote
  request for each platform (Google Ads, Facebook, Instagram, LinkedIn, Google Business Profile, TikTok, YouTube), with date ranges,
  a plain-English verdict (likes are reach; a platform earns budget only by bringing quote requests), the ad budget cap ($300 to end
  Feb), campaigns vs targets, and most-liked posts. Sheet "Source" text is mapped to a platform (Meta/fb → Facebook, ig → Instagram...).
- **Social inbox**: every comment, DM and review sorted into Good, Hit (25+ likes, adjustable), Bad, Question or Spam. Flagged
  ("You answer"): complaints, low reviews, questions without a standard answer, and possible jobs. Flagged questions and complaints
  go to Customer support automatically (rule can be switched off). Each item has a drafted reply to edit and approve, Add to Sales
  (possible job), Hide spam, Done. Auto-reply rules per category default to "draft, I approve"; auto-send needs a confirm, only
  covers thank-yous and standard answers (hours, area, how it works, joining), never price questions, possible jobs or complaints.
  Never hide genuine negative comments or reviews (ACCC online reviews guidance).
- Live feed (not built): Metricool (or Meta Business Suite for Facebook/Instagram) → M_Social via its export or API/n8n; approved
  replies go back through the same tool. Metricool Advanced (API) is needed for fully automatic sync; until then rows can be pasted.

### Contacts tab

- One list for clients, subcontractors and suppliers, as people and as companies. Search (name, company, phone, email, trade),
  filter (type, people/companies, trade), sort by any column, tap a number to call (HubSpot calling once connected, otherwise the phone app).
- Detail page per contact: details (editable), people at the company, their jobs or quotes, "About them" notes, comments and call history.
- Call notes: tick consent, paste or receive the transcript, Claude suggests a summary, "About them" notes and follow-ups.
  Nothing is saved until approved. Sensitive information (health, religion, politics, union, ethnicity, sexuality, criminal record) is never saved.
- "Export for HubSpot (CSV)" uses HubSpot's import column names.
- DEMO: fictional contacts only (CON-9xxx, ACMA fictional numbers, `.example` emails). Real contact lists must never go in `portal/app` or `site/`.
- LIVE (not built yet): Operations Sheet `Contacts` tab behind sign-in (new columns: Type, Mobile, Office, Qualified on, Source and consent,
  HubSpot ID, About them), two-way sync with HubSpot contacts and companies (private app token in Apps Script properties, never in the site),
  transcripts from Pocket or HubSpot calling read by Claude through Portal.gs. Privacy policy needs a line on call recording and relationship notes first.

### Documents tab

- One place to open WeQuote's Google Workspace: the **WeQuote** shared drive and its folders A–F (Builders, Subcontractors,
  Jobs and Tenders, RFQs and Chasing, Quote Levelling, Money and Reporting), plus Drive, Gmail, Calendar and Sheets.
  Code: `portal/app/docs.js`.
- **Links only.** The portal never grants access: Google Drive sharing does. Each person needs to be a member of the WeQuote
  shared drive (or have the folder shared with them) and be signed in to Google with their @wequote.com.au account.
  Links add `authuser=<their email>` so they open in the WeQuote account, not a personal Gmail.
- No folder IDs, file names or contents are in this public repo. Where links come from: LIVE, `p.docs` in Portal.gs lists the
  shared drive's top folders (team only; set Script property `DOCS_DRIVE_ID` to the shared drive's ID); otherwise links a team
  member pasted under "Set folder links" (this browser only, Google Drive folder links only); otherwise `DOCS` in config.js;
  otherwise Drive's "Shared drives" page.
