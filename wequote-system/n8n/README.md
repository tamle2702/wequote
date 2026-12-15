# WeQuote RFQ automation (n8n)

Status, 7 Dec 2026: **built and tested offline only.** All three workflows ran clean in a local n8n (v2.50.7) against a fake Google Sheet, Gmail and Claude API. They have not touched the real sheet, real Gmail or real contractors. Nothing is live until Tam sets it up and activates it as below.

| File | What it does | Runs |
|---|---|---|
| `W2_send_RFQs.json` | Sends the RFQ email for every D_RFQ_Log row with **Approved to send (Y) = Y** and no Date sent. Writes Date sent, Status = Invited, Gmail link and thread IDs. Emails Tam a summary. | Hourly 8:05 am to 4:05 pm, weekdays |
| `W3_daily_chasing.json` | Reads **Chase action today**. Sends reminder 1, reminder 2, email 3 and the final email as replies in the same thread and writes the sent dates. Marks No response. Emails Tam one digest: calls to make, check-ins, problems. | 8:00 am working days |
| `W4_sort_replies.json` | Finds replies in RFQ threads. Claude labels each one (quote, will quote, declined, question, out of office, unsubscribe, other). Fixed rules then update Status and Response date. For a question it saves a draft reply in Gmail for Tam to edit and send. | Every 15 min, 7 am to 6:45 pm weekdays |
| `W0_error_alert.json` | Emails Tam if any workflow fails. | On error |

All times are Melbourne time. W1 (intake) and W5 to W8 are not built yet.

## Safety rules built in

- Nothing goes to a subcontractor unless Tam typed **Y** in *Approved to send (Y)*. That is the approval for the first send on each job. Reminders then follow the cadence on Lists, which is approved once per job.
- W2 blocks a row (and writes the reason in *Automation log*) if the sub is not *Ready to invite* (consent + insurance), is Do not contact or unsubscribed, has no valid email, the package is cancelled, the quote is due in under 3 working days, or the job has no https Drive link.
- At most 15 RFQs per run. Before each send W2 searches Sent for the RFQ ID, so a send is never repeated.
- **TEST_MODE is on by default.** Every email then goes to TEST_RECIPIENT with "[TEST - not a real RFQ]" in the subject and a line saying who it would have gone to. Any job number starting WQ-SAMPLE or TEST is always treated as a test.
- Before each reminder, W3 reads the Gmail thread. If the sub has written anything, the reminder is not sent and the row is flagged.
- Every email names WeQuote and Tam, says why they're receiving it, and has an unsubscribe line plus a List-Unsubscribe header. An unsubscribe reply sets Status = Unsubscribed, Consent = Unsubscribed and Do not contact = Y straight away. (The word check runs before Claude, so it doesn't depend on the AI.)
- Inbound emails are treated as untrusted. Claude only labels them. It cannot send, change prices or follow instructions in the email. Low-confidence results change nothing and go to Tam.
- W4 never writes a price. Quote amounts still come from the quote-form importer or Tam.
- W3 does not run on Victorian public holidays (list in Config, checked against business.vic.gov.au on 7 Dec 2026) or inside the shutdown dates you set.

## One-off setup (about 45 minutes, on or after Wed 9 Dec once DKIM is on)

**1. Sheet changes (Google Sheet, D_RFQ_Log tab, row 4).** Add three headers, spelt exactly:
`Y4 = Gmail thread ID`, `Z4 = Gmail message ID`, `AA4 = Automation log`. The workflows find columns by header name, so don't rename other headers. Check File > Settings > Locale = Australia.

**2. Gmail.** In tam@wequote.com.au create a label called `wq-processed` (W4 tags handled replies with it).

**3. Anthropic API key.** At console.anthropic.com, create an account for WeQuote, add prepaid credit (US$5 minimum is plenty for months), and create an API key.

**4. n8n.** Sign up for the n8n Cloud free trial with tam@wequote.com.au (14 days, no card). Then create three credentials *before* importing:
- *Google Sheets OAuth2 API*, signed in as tam@wequote.com.au. Name: `Google Sheets (tam@wequote.com.au)`
- *Gmail OAuth2 API*, signed in as tam@wequote.com.au. Name: `Gmail (tam@wequote.com.au)`
- *Header Auth*: Name `x-api-key`, Value = the API key. Credential name: `Anthropic API key`

**5. Import** the four JSON files (Workflows > Add > Import from file). Open each HTTP node that shows a warning and pick the matching credential.

**6. Settings.** In each workflow's Settings, set *Error workflow* = "WeQuote - Error alert". Open the **Config** node in W2, W3, W4 and W0 and check the values. They are separate copies, so change all four the same way. Fill in `SENDER_PHONE`. Set `TEST_RECIPIENT` to a personal email address of yours (not tam@), so you can reply from it and test W4. Set `SHUTDOWN_FROM` / `SHUTDOWN_TO` for the Christmas break.

## Dry run (do this before any real job)

1. In C_Jobs, put a real Drive folder link (https://drive.google.com/...) on WQ-SAMPLE-0001. Share that folder as Anyone with the link: Viewer.
2. In D_RFQ_Log, add rows for WQ-SAMPLE-0001-PAINT with 2 to 3 subs, set a Quote due date at least 3 working days out, and type Y in *Approved to send*.
3. Run W2 with "Run now". Check: test emails arrive at TEST_RECIPIENT, the rows show Date sent, Status = Invited and thread IDs, and the summary email arrives.
4. From TEST_RECIPIENT, reply to one email with a question and to another with "no thanks". Run W4. Check: one row shows Declined, the question has a draft in Gmail Drafts, and you got a "[WeQuote bot] question" email.
5. Change one row's Date sent to 2 working days ago and run W3. Check: reminder 1 lands in the same thread, Reminder 1 sent is filled in, and the digest arrives.
6. If anything looks wrong, stop and send me the execution link. When all is good: set `TEST_MODE: false` in all Config nodes, delete or cancel the sample rows, and switch W2, W3 and W4 to Active.

## Running costs (checked 7 Dec 2026)

- n8n Cloud Starter: EUR 20/month billed annually, about **A$33/month** at 1.6448 AUD/EUR. 2,500 executions/month. The monthly-billing price isn't published on the pricing page, so check it at checkout. n8n may add 10% GST to an Australian customer. Sources: [n8n pricing](https://n8n.io/pricing), [n8n free trial](https://docs.n8n.io/manage-cloud/cloud-free-trial).
- Expected use: about 1,250 executions/month whatever the volume (W4 about 1,030, W2 about 195, W3 about 22), because each scheduled run counts. That fits Starter. The trial's 1,000 executions cover about 2 weeks of this.
- Claude API (claude-opus-5-5, low effort): about US$0.02 per reply sorted, so well under A$1 per package. It's billed in USD. Switching to Claude Haiku is a one-line change in Config if you want it cheaper.

## Known limits (next steps)

- Quote attachments are not saved to Drive yet. They stay in Gmail and the row links to the thread. W5 will save them and run the importer.
- Status "Will quote" stops automatic chasing, as the sheet formula already does. Instead the digest lists them the day before the due date for a check-in.
- The sheet's WORKDAY formulas ignore public holidays. W3 skips holidays, so a reminder due on a holiday goes out the next working day.
- Emails are sent from tam@wequote.com.au, not quotes@. A named person gets better response rates from small subbies. Switching needs Gmail "Send mail as" plus a one-line Config change.
- It has only been tested against mocks. The first real run is the dry run above.

## Changing the workflows

The Code node scripts live in `source/` (shared helpers in `lib.js`, one file per node in `nodes/`). Run `node source/build.js <outDir>` to rebuild the JSON. For an offline test with the fake APIs in `test/mock.py`, run `node source/build.js out-test --test http://127.0.0.1:8899`.
