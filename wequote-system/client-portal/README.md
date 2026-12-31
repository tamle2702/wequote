# WeQuote client app (quote tracking portal)

Built 12 Dec 2026 (v2 same day: Scope tab, subbie questions, voice/file answers, formal subbie email drafts). Status: **built and tested against sample data. Not deployed, not connected to the live Sheet yet.**

Clients sign in on their phone (Android or iPhone) and see every quote package WeQuote is running for them, live from the Operations Sheet.

- Demo (sample data, private to Tam): https://claude.ai/artifact/Seu9wsjvxBsVJpz8AHfKmR
  Sign in with any email, code `123456`.

## What the client sees

For each job, each trade package shows:

| Phase | Shown when (from the Sheet) |
|---|---|
| 1 Received | C_Packages Status = Not started |
| Gate: Scope confirmed | Passes once RFQs go out. Shows "waiting on you" while a *Scope for approval* update is open |
| 2 Out to subcontractors | Status = RFQs sent, or any D_RFQ_Log row has a Date sent |
| 3 Chasing and questions | Status = Chasing, or any reminder/call date is filled, or a *Subbie question* update exists |
| Gate: At least 3 quotes in | Min quotes met = Y, or 3+ RFQ rows with Status "Quote received" |
| 4 Comparing quotes | Status = Levelling |
| Gate: Your review | "waiting on you" while a *Quotes for review* update is open |
| 5 Done | Delivered date is filled |

Plus, per package:
- **Counts**: invited, quotes in, follow-ups made, declined.
- **Activity** tab: anonymised log built from D_RFQ_Log ("Follow-up emails sent (3)", "Quotes received (1)") plus anything Tam writes on P_Updates.
- **Waiting on you**: questions and approvals. The client can Reply or Approve in the app; it lands on P_Updates and Tam gets an email.
- **Feedback** tab: 1-5 stars + comment, saved to P_Feedback, emailed to Tam.
- **Scope** tab: the SOW fields from C_Packages (drawings/specs, supply/install, inclusions/exclusions/clarifications, doc revisions, subbie due date) plus an optional `SOW link` column. The client taps *Suggest a change*, types the corrected wording and why. It goes to P_Updates as a *Scope change request*; the client sees "waiting on WeQuote". **Clients never edit C_Packages directly**: Tam applies it (menu), and if RFQs are already out a *scope amendment* email is drafted for all invited subbies.

## Subbie questions → client answer → formal email (v2)

1. A subbie asks by email, phone or SMS. Tam selects their row on D_RFQ_Log > WeQuote Portal > *Log subbie question*: picks the channel, pastes their wording (internal), and the client-facing version (no names). It lands on the client's "Waiting on you".
2. The client answers by **text, voice note, or files** (photos, PDF, Word/Excel; max 3 files, 8 MB each; voice up to 3 min). Voice notes are transcribed live on the phone where the browser supports it (Android Chrome; iPhone Safari varies) and the client can fix the words. No transcript = Tam listens.
3. **Quick check (filter #1)**: before sending, Claude checks whether a subbie could price from the answer. If it's vague ("maybe", "same as before") the client gets a one-line tip: *Add more* or *Send as is*.
4. Files and the voice note are saved to Drive (`WeQuote client uploads/<job>/<package>`). Drive links are never sent back to the client.
5. **Formal draft (filter #2)**: Claude turns the answer into a formal clarification email (restates the question, sets out what the builder said as points, adds nothing the builder didn't say, never names the builder, ends with "forms part of the RFQ... shared with all invited subcontractors"). Saved on **P_Outbox** as *Draft - review*, or *Needs client follow-up* with the question Tam should ask. Tam gets the draft by email. Voice files are never forwarded to subbies; other attachments are.
6. **Tam approves (filter #3)**: edit Subject/Body on P_Outbox if needed, select the row > *Send selected outbox email*. Default recipients: every invited subbie who hasn't declined and isn't Do-not-contact (fair, like-for-like pricing); set *Send to* = *Asker only* to limit it. Sent one by one, in the subbie's existing Gmail RFQ thread when the thread ID is on D_RFQ_Log. The client then sees "We sent your answer to N subcontractors".
- `TEST_MODE: true` (default) sends every outbox email to Tam with [TEST] in the subject. Set false after a dry run.
- Without an `ANTHROPIC_API_KEY` script property, no check runs and a plain template draft is used. Cost with the key: about 1-3 cents per answer (Claude Opus 5.5, low effort).

Never sent to the client: subcontractor names or contact details, individual quote prices, internal notes, Tam minutes, fees, other builders' jobs. Cancelled packages are hidden.

## How it is built (cost: $0/month)

```
Phone app (PWA: HTML/JS, installable)  --->  Apps Script web app (bound to the Operations Sheet)  --->  Sheet tabs
app/  hosted on any static HTTPS host           backend/Code.gs                                          C_Jobs, C_Packages, D_RFQ_Log, A_Builders
                                                                                                         + new P_Users, P_Updates, P_Feedback
```

- **Why an installable web app (PWA), not App Store apps**: no store fees or reviews, one codebase, updates are instant. On Android, Chrome offers "Install app". On iPhone, Safari > Share > Add to Home Screen. It opens full screen with the WeQuote icon. If builders later expect a store listing, the same app can be wrapped (e.g. PWABuilder/Capacitor) and submitted; that needs an Apple Developer Program membership (yearly fee) and a Google Play developer account (one-off fee). Check current fees on developer.apple.com/programs and support.google.com/googleplay/android-developer/answer/6112435 before deciding.
- **Sign-in**: email + 6-digit code sent from quotes@ (10 min expiry, 5 tries, 3 codes per 15 min). No passwords. Sessions last 30 days. Same reply whether or not an email is registered.
- **Access control**: every request re-checks P_Users (Active = Y). Set Active to N and that person is locked out at their next refresh. A package is only shown if its *job* belongs to the client's Builder ID.
- **Client text** is cut to 2,000 characters and can't be read as a formula.

## Files

- `backend/Code.gs`: the whole backend. Paste into Extensions > Apps Script on the Operations Sheet.
- `app/`: the phone app. `config.js` holds the backend URL (empty = demo mode).
- `test/harness.js`: runs Code.gs in Node with mocked Google services and a sample Sheet. `node test/harness.js` (30 tests: scope view and change requests, subbie question privacy, uploads, voice, Claude check/draft/fallback, outbox recipients, isolation between clients, no leaks of subbie names/prices/notes, sign-in limits, phases, gates, feedback, replies, approvals, revoke, logout). `--demo app/demo-data.js` regenerates the demo data.

## Go-live steps (about 30 minutes; nothing here contacts a client)

1. **Backend**: open the Operations Sheet > Extensions > Apps Script. New file `Code.gs`, paste `backend/Code.gs`. Check `CONFIG` at the top (NOTIFY_EMAIL, FROM_ALIAS quotes@, APP_URL).
2. Run `setup` once (Run menu). Approve the Google permission screen (Sheets, Gmail, Drive, external requests). It creates P_Users, P_Updates, P_Feedback, P_Outbox, a `SOW link` column at the end of C_Packages, the Drive uploads folder and a daily 3am session clean-up.
   Optional: Project Settings > Script properties > add `ANTHROPIC_API_KEY` (same key as the n8n W4 workflow) to turn on the answer check and formal drafts.
3. **Deploy** > New deployment > Web app. Execute as: **Me**. Who has access: **Anyone**. Copy the URL ending in `/exec`. ("Anyone" lets the app reach it; the code itself only returns data after a valid sign-in.)
4. **App**: put that URL in `app/config.js` as `API_URL`.
5. **Host** the `app/` folder on HTTPS. Recommended: Cloudflare Pages or Netlify free tier, as `portal.wequote.com.au` (one CNAME record in VentraIP DNS). Decide alongside the main website hosting.
6. **Test**: add yourself on P_Users (your email, a TEST builder ID, Active Y), put a TEST job + package on C_Jobs/C_Packages with that builder ID, sign in on your phone, install it, add an update, reply, leave feedback. Delete the TEST rows afterwards.
7. **First client**: add their row on P_Users, then WeQuote Portal menu > *Email portal invite to selected user*. Tam approves every invite (the menu asks).

## Day-to-day for Tam

- Most of the progress updates itself from what the n8n workflows already write (RFQ dates, reminders, calls, responses, Status, Delivered date).
- To tell the client something: select the package row on C_Packages > WeQuote Portal > *Add update for selected package*, or type a row on P_Updates. Types that need the client (*Question for you*, *Scope for approval*, *Quotes for review*) get Needs client action = Y automatically.
- Replies, approvals and feedback arrive by email, prefixed `[WeQuote portal]`.

## Known limits / next steps

- Not deployed. Steps 1-6 above are needed before any client can use it.
- Voice notes don't work inside the claude.ai demo (the viewer blocks the microphone); they work in the hosted app. Tested with a simulated microphone.
- Subbie questions are logged by Tam from the Sheet menu. Next: let the n8n W4 workflow (which already spots questions in subbie replies) create the P_Updates row automatically; calls/SMS stay manual.
- Gmail API caps: Workspace allows ~2,000 recipients/day; one clarification to 5 subbies = 5.
- No push notifications yet (iPhone supports web push for home-screen apps from iOS 16.4; add later if clients want "ping me when quotes are in").
- Logo in the icon is the three-bubble stack placeholder; swap `app/icons/*` once the logo is final.
- Apps Script web apps answer in about 1-2 seconds; fine for a handful of clients. Revisit if it passes ~50 active users.
- Add the portal to the Privacy Policy being written in the legal thread (it stores client emails, login times and feedback).

## Portal (team + client)

`backend/Portal.gs` adds the WeQuote Portal (team Google sign-in, Projects view, actions, chat with Claude, Gmail quote status). It lives in the same Apps Script project as `Code.gs`. Front end and setup: `portal/README.md`. Tests: `node test/portal-test.js`.

### Company documents (`backend/Docs.gs`)

ABN, public liability, WorkCover and other documents per company. Records are in `P_CompanyDocs`, files in a private Drive folder (made on first use, id kept in `COMPANY_DOCS_FOLDER_ID`). A confirmed certificate updates the expiry, cover and WorkCover input cells on `B_Subcontractors`; the formulas there do the rest.

- `DOCS_LIVE` = Y starts the reminders: 30 and 7 days before the expiry, the day after, then twice more two weeks apart. Weekdays 9 am to 4 pm, one email per company. Until then nothing goes out by itself and the Ask button sends Tam a [TEST] copy.
- Only subbies we already deal with are asked (consent recorded, a document on file, or a quote request sent). Never anyone marked Do not contact.
- Replies are matched by the `[SUB-0001-DOCS]` tag in the subject, saved as "To check", and count only after a person confirms the expiry. It runs after the Gmail sync, so there is no new trigger.
- Updating a client (certificates attached) needs an approver and follows `RECS_LIVE`.

### Contacts chat (`backend/Assist.gs`)

Type, speak or attach a PDF or photo, and Claude adds or edits companies and people, moves someone, adds a note, records consent or files a certificate. Changes are saved at once, listed, and can be undone. It can't delete, email, or touch jobs and money. Log in `P_Assist`.

- Needs `ANTHROPIC_API_KEY`; shares the daily limit with Ask Claude. Speech is turned into text by the browser (Chrome and Safari), so recordings can't be attached.

### Chats with subbies (`backend/Subchat.gs`)

Email and text with one subbie on one trade. Email is read from Gmail when the chat opens (threads found through `G_Mail`). Texts use the Mobile Message API and are stored in `P_Texts`; replies are fetched while a chat is open and at each Gmail sync.

- `SUBCHAT_LIVE` = Y sends for real. Until then every message goes to Tam only, marked [TEST].
- `SMS_USER`, `SMS_PASS`, `SMS_FROM` (the number we text from). Without them there is no text option. Enter them in Script properties, never in the code.
- A subbie marked Do not contact can't be messaged. A text of STOP sets that mark by itself.

### Quotes and recommendation (`backend/Quotes.gs`)

Team only. The trade page lists every quote in (price, included, left out, cost to add what's missing) from `E_Levelling` and `D_RFQ_Log`, suggests the lowest like-for-like price that has nothing left to check, and keeps the decision in `P_Recommend` (made on first use). `Quotes.gs` goes in with `Portal.gs`: `Portal.gs` calls it.

- `p.quoteFile` returns the file a subbie emailed (team only, quote file types only, their own messages only, up to 15 MB). It finds the thread through `G_Mail`, so the package ID has to be in the email subject.
- `portal/app/report.js` builds the comparison PDF in the browser once two prices are in, with the subbies' PDFs attached behind it (`pdf-lib.min.js`, MIT). Word and Excel files, and locked PDFs, are named in the report instead of attached.
- Saving a quote writes input columns only, and adds an `Inclusions` column to `E_Levelling` if there isn't one.
- `APPROVERS` (Script property, comma list): who can approve and send. Default tam@wequote.com.au.
- `RECS_LIVE` = Y: "Send" emails the client, posts a Delivered update and marks the package Delivered. Until then it only emails Tam a [TEST] copy.
- A quote that changes after approval blocks the send until it's approved again.

## Website forms (Leads.gs)

The website's quote form and contact form post to the same web app (actions `lead` and `leadFile`, no login). Each one adds a row to
`M_Leads` (LEAD-0001 up), emails tam@wequote.com.au with reply-to set to the visitor, then saves attachments to
Drive: WeQuote client uploads / Website requests / LEAD-xxxx. n8n isn't involved.

To deploy: in the Sheet's Apps Script project, add a script file called `Leads` with the contents of `backend/Leads.gs`, add the two
`lead` lines to `doPost` in Code.gs (or paste the whole file), save, then Deploy > Manage deployments > edit > New version.
The /exec address stays the same. No setup function to run: the four extra `M_Leads` columns appear with the first request.

Limits: 40 requests an hour, 5 per email address, 5 files of 10 MB each. Only the hosts listed in `site-build/wq-leads.js` send anything.
Tests: `node test/leads-test.js`.

## Invoicing and discounts (Billing.gs)

Team portal tab **Invoicing** (`portal/app/billing.js`), backend `backend/Billing.gs`.

| Step | What starts it | What is written | Who approves |
|---|---|---|---|
| To invoice | A package is Delivered with no invoice number (`C_Packages`) | Nothing | |
| Draft | "Create draft" | New row in `F_Invoices`, invoice number on the package | Tam |
| Discount | Picked on the draft | Discount ID and dollars on the invoice; that row's amount formula takes it off | Tam |
| Sent | "Send invoice" | PDF by email from accounts@, invoice date, sent to, sent at | Tam |
| Reminders | Ready 3 days before the due date, then 1, 7 and 14 days after | Reminders sent, last reminder | Tam presses send each time |
| Paid | "Mark paid" | Amount paid, paid date | Tam |

Setup, once, in the Apps Script project of the Operations Sheet:
1. Add a file `Billing` and paste `Billing.gs`. Replace `Ops.gs` and `Portal.gs` with the versions here.
2. Run `billingSetup()` and accept the permissions. It adds `F_Discounts` and new columns at the end of `F_Invoices`.
3. Project Settings > Script properties: add `INVOICE_BANK` with the bank details to print, lines separated by `|`. Never put them in the repo.
4. In Gmail > Settings > Accounts, check accounts@, hello@ and quotes@ are under "Send mail as". Otherwise emails go from tam@.
5. Deploy > Manage deployments > New version.
6. Send yourself an invoice: test copies come to Tam and the invoice stays a draft. When happy, add Script property `BILLING_LIVE` = `Y`.

If GST registration changes, set the rate in the Lists tab first, then check the PDF: it switches to "Tax invoice" when GST is above zero.

Tests: `node test/billing-test.js` and `node test/billing-live-ui.js`.

## Requests: emails, calls and website forms (Requests.gs)

Team portal tab **Requests** (`portal/app/inbox.js`), backend `backend/Requests.gs`. It does not need Billing.gs.

| Comes in by | How | Automatic? |
|---|---|---|
| Email | Sent to hello@, quotes@ or accounts@, or to tam@ from a customer we have a job with | Yes, checked every 10 minutes |
| Phone | **Log a call** in the portal, or a note sent from a staff address to calls@ (subject = who called) | One step by hand |
| Voicemail | The phone company emails voicemails to calls@ and its domain is in `CALLS_FROM` | Yes, once there is a business number |
| Website | Price request and contact forms (`Leads.gs`) | Yes |

Each one becomes a row in `G_Inbox` (type, builder, project, due day, draft reply) and a task in `P_Actions`. The builder is matched by email,
company domain or phone number. **Send reply** answers in the same Gmail conversation, from the address they wrote to, with the signature, and
ticks the task off. If they write back, the request and its task reopen. Replying straight from Gmail is picked up too.
"Start a new job" adds a `C_Jobs` row at stage Enquiry; trades and drawings are added as usual (don't also label that email `wq-new-job` for n8n W1, or the job is created twice).

Not automatic, on purpose: nothing is sent without a person pressing Send, and a request to stop contact still has to be marked "Do not contact" in `B_Subcontractors`.
The next-working-day due date skips weekends and the Victorian public holidays listed in `REQ.HOLIDAYS` (checked to the end of 2027).

Setup, once, in the Apps Script project of the Operations Sheet:
1. Google Admin: add `calls@wequote.com.au` as an alias of tam@ (free).
2. Paste `Requests.gs` as a new file `Requests`. Replace `Ops.gs`, `Portal.gs` and `Leads.gs` with the versions here, and add `Billing.gs` (Ops.gs calls it; it does nothing until `billingSetup()` is run).
3. Run `requestsSetup()` and accept the permissions. This starts the 10-minute Gmail check.
4. In Gmail > Settings > Accounts, check hello@, quotes@ and accounts@ are under "Send mail as". Otherwise replies go from tam@.
5. Script properties: `SIGN_PHONE` and `SIGN_ROLE` for the signature (optional).
6. Deploy > Manage deployments > New version. Send a test reply: it comes to tam@ marked [TEST] and nothing else changes.
7. When happy, set `REQUESTS_LIVE` = `Y`. To let Claude sort requests and write drafts, set `ANTHROPIC_API_KEY` and `REQUESTS_AI` = `Y` (at most 100 a day).

Tests: `node test/requests-test.js` and `node test/requests-live-ui.js`.
