# Website V8: one public site (Cloudflare Pages)

`site/` is everything public on wequote.com.au, built from sources:

| Path on the site | What | Source |
|---|---|---|
| `/` | Website V8 (V7.1 + client documents + project chat + link to the team portal) | `website-demo/v8/V8.dc.html` |
| `/portal/` | WeQuote Portal: team side (Projects, trades, actions, chat with Claude, Gmail status) | `portal/app/` |
| `/demo/` | Side-by-side demo: builder on the website (left) and the WeQuote team portal (right) | `site-build/demo/` |

Cloudflare Pages settings: build command `python3 site-build/build_v8.py --check`, output directory **`site`** (never the repo root).

## Rebuild after a change
```
python3 -I website-demo/v8/source/v8_patch.py website-demo/v7-1/V7-1.dc.html website-demo/v8/V8.dc.html   # only if V7-1 changed
python3 -I site-build/build_v8.py
```
`build_v8.py` exports the website (template parsed in Python, page logic copied, Preact 10.29.8 vendored),
copies the portal into `site/portal/`, adds the demo page, then checks the whole folder for real emails,
real record IDs, API keys and private folders. It fails if anything looks private.

## Home page film and motion (V8.2, V8.3)
- Footage: free Pexels clips (Pexels licence: free for commercial use, no credit needed). Sources, what each shot shows
  and the licence notes are in `site-build/media/CREDITS.md`.
- `python3 -I site-build/media/make_media.py` downloads the source clips to /tmp (never the repo) and writes the cut,
  graded films into `site-build/media/`: `hero-1080.mp4` / `hero-720.mp4` (16:9), `hero-portrait.mp4` (9:16 for phones),
  short seamless loops (`step-1..4`, `band`, `close`) and posters. `build_v8.py` copies them to `site/assets/media/`.
- Chapter times printed by `make_media.py` go into `data-t` on the chapter buttons in `website-demo/v8/source/home_v8.html`.
- `site-build/wq-motion.js` runs the film (chapters, "Watch the film" mode, pause when covered), scroll reveals, the
  sticky "How it works" stage, living loops, parallax and the section dock. It only adds `<video>` tags to empty
  placeholders and toggles classes, so the Preact page logic is untouched. Reduced-motion users get still posters.
- Keep every media file under 24 MB (Cloudflare Pages limit is 25 MiB a file); `build_v8.py` checks this.
- Opening (V8.3): the "Quote of the week" card is a film title card (letterbox bars, serif quote over the film's first
  frame). At 4.85 s its `wqHit` animation drops the veil and `wq-motion.js` starts the film from frame one with a
  push-out and a burst of light (`.ehHero.hit`), then the title and header arrive. Skip or a click does the same at once.
- Header (V8.3): on the home page it floats as see-through glass. `wq-motion.js` sets `html.wq-hdr-dark` while the film
  or a section marked `data-hdr="dark"` (sunset close, footer) is under it, giving dark glass with white tabs; over the
  paper sections it is light glass with ink tabs. How it works, Trades and Pricing stay visible on tablet widths.

## How the two dashboards link
- Builder logs in on the website (header "Log in"). The portal's builder door now points there, so a client has one login.
- WeQuote staff use `/portal/` (footer link "WeQuote team" on the website).
- Client actions on the website dashboard go to the team: project chat messages, urgent follow-up, scope approved,
  scope change, answers to subbie questions, new documents. Each shows in the portal's "With client" thread and,
  where work is needed, as a numbered action marked "From the client dashboard".
- Team replies in the portal's "With client" thread show in the builder's Project chat on the website.
- DEMO: this runs in the browser through `assets/wq-bridge.js` (nothing leaves the browser). Reset it on `/demo/`.
- LIVE (phase 1, not built yet): the website dashboard calls the same Apps Script backend as the portal
  (Code.gs client sign-in + Portal.gs P_Chat / P_Actions), and the bridge is removed.

## Rules
- Never put leads, contact lists, the operations workbook or any private data in `site/`.
- Everything is still a DEMO: quote form, payments, log-in and chat have no backend yet.
