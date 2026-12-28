# RFQ email templates (19 Dec 2026)

These are the emails W2 and W3 send. The workflows fill in the bracketed parts from the sheet. Wording lives in `source/lib.js` and `source/nodes/w2_plan.js` / `w3_plan.js`; change it there and rebuild.

Nothing goes out until Tam types **Y** in *Approved to send* for that subcontractor on that package, and only to subcontractors whose *Ready to invite* = YES (consent recorded + insurance current).

## 1. First RFQ email (W2)

**Subject:** Quote request: [Trade] - [Project], [Suburb] - due [Thu, 14 Jan] [[Package ID]]

> Hi [first name, or "there"],
>
> We're pricing the [trade] package for [project] in [suburb] and would like [company] to quote.
>
> Quotes due: [Thursday 14 January 2027]
> Drawings, specs and quote form: [RFQ docs folder link]
>
> The quote form lists the scope and quantities. Filling it in, or sending your own quote that covers the same items, lets us compare quotes like for like.
>
> So we can compare quotes fairly, please make sure yours shows:
> [trade list, below]
>
> The form also asks whether we can use your rates, with your name removed, in WeQuote's pricing benchmarks. That's optional and doesn't affect your quote.
>
> Could you reply to let me know if you'll be pricing it? A quick "no thanks" is fine too.
>
> Thanks,
> Tam Le
> WeQuote
> tam@wequote.com.au | [phone, once filled in Config]
>
> --
> You're getting this because [consent reason]. Reply "unsubscribe" and we won't email you again.
> Sent by WeQuote (ABN 11 751 126 196), Melbourne VIC, tam@wequote.com.au.
> Ref: [RFQ ID]

### Trade lists

| Trade code | "Please make sure yours shows" |
|---|---|
| PAINT | number of coats and the paint system you've allowed (and if it matches the nominated brand); surface prep, patching and any sealing of new plasterboard; access equipment and any after-hours work |
| PLAST | each wall type (stud size, board type and height) and ceiling type as separately priced lines; fire and acoustic sealing, access panels and backing for fixtures; access equipment, and whether set and finish level is Level 4 or 5 |
| FLOOR | the products you've allowed against the finishes schedule (or an equal, named); floor prep and moisture testing, or say if that's excluded; skirtings, trims and transition strips |
| TILE | tile supply (included, or labour only if tenant/builder supplies); screed to falls and waterproofing, and whether you provide the waterproofing certificate; trims, movement joints and silicone |
| CLEAN | the areas and levels you've allowed (floor area is on the form); glazing inside and out, and any high-level cleaning; how many visits you've allowed (rough clean, final detail clean) |
| CONREC | grinding and levelling rates per m2, plus crack repairs per lm; whether you need a site inspection before you can lock in the price; dust extraction and any after-hours work |
| Any other trade | your price against each line on the form, or your own breakdown covering the same items; anything you've excluded or assumed; your current lead time and how long the price is valid |

### Consent reasons (from *Consent status* on B_Subcontractors)

| Consent status | Footer says "You're getting this because..." |
|---|---|
| Existing relationship | we've worked with you before |
| Opted in (written) | you asked to receive quote requests from WeQuote |
| Verbal consent (call) | you told us on the phone you're happy to receive quote requests |
| anything else | you agreed to receive quote requests from WeQuote |

A subbie with no real consent shouldn't be *Ready to invite* in the first place. Keep the evidence in *Consent date / evidence*.

## 2. Follow-ups (W3, replies in the same thread)

All have the same signature and footer, and are skipped automatically if the subbie has already replied.

- **Reminder 1 (working day 2):** Just checking you got the quote request below for the [trade] package at [project]. Quotes are due [date]. If it's not one for you, a quick "no thanks" is fine and I'll take you off this job.
- **Reminder 2 (day 4):** Following up on the [trade] quote for [project], due [date]. Are you able to price it? Just reply "yes" or "no" so I can plan around it. Docs and quote form: [link]
- **Calls (days 5 and 6):** on Tam's morning digest, not emailed.
- **Email 3 (day 7):** Quotes for the [trade] package at [project] close [date]. I'd still like to include you. If you need more time or have a question on the scope, reply and let me know.
- **Final email (day 9):** Last email from me on this one. If I don't hear back by [date + 2 working days] I'll close off your invite for the [trade] package at [project]. No problem at all if the timing doesn't suit, and I'll keep you in mind for the next job.

## Spam Act checklist (how the emails meet it)

The Spam Act 2003 covers commercial electronic messages. ACMA's rules: have consent, identify who you are, and include a working unsubscribe that's actioned within 5 working days. Sources: [ACMA: Dealing with spam](https://www.acma.gov.au/dealing-with-spam), [ACMA fact sheet: email and SMS unsubscribe rules (May 2024)](https://www.acma.gov.au/sites/default/files/2024-05/Fact%20sheet%20-%20email%20and%20SMS%20unsubscribe%20rules.pdf).

- **Consent:** W2 only sends to *Ready to invite* = YES, which needs a consent status. The footer says which consent applies.
- **Identify:** name, business name, ABN, location and email in every email. Change `BUSINESS_ABN` in Config to the Pty Ltd's ABN once it exists.
- **Unsubscribe:** reply "unsubscribe" (plus a List-Unsubscribe header). W4 checks for the word before Claude runs and sets Do not contact = Y within 15 minutes on working days, well inside 5 working days. No cost to the subbie, no login needed.
- A public email address on a website isn't consent on its own (project rule), so new subbies get a permission call or message first.
