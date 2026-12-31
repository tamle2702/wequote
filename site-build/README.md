# Website V9: one public site (Cloudflare Worker `wequote`)

`site/` is everything public on wequote.com.au, built from sources:

| Path on the site | What | Source |
|---|---|---|
| `/` | Website V9 (V8's pages and logic, new home page and look) | `website-demo/v9/V9.dc.html` |
| `/portal/` | WeQuote Portal: team side (Projects, trades, actions, chat with Claude, Gmail status) | `portal/app/` |
| `/demo/` | Side-by-side demo: builder on the website (left) and the WeQuote team portal (right) | `site-build/demo/` |

Cloudflare settings: build command `python3 site-build/build_v8.py --check`, output directory **`site`** (never the repo root).

## Rebuild after a change
```
python3 -I website-demo/v9/source/v9_patch.py website-demo/v8/V8.dc.html website-demo/v9/V9.dc.html   # after any change in v9/source/
python3 -I site-build/build_v8.py
```
`build_v8.py` exports the website (template parsed in Python, page logic copied, Preact 10.29.8 vendored),
copies the portal into `site/portal/`, adds the demo page, then checks the whole folder for real emails,
real record IDs, API keys and private folders. It fails if anything looks private.

## Home page (V9)
- `website-demo/v9/source/home_gen.py` holds the words and the numbers: the 20-call log, the three example quotes
  (it stops if they don't add up) and the 10-day programme. `home_v9.css` styles the home page, `pages_v9.css` the header,
  chat button and every other page. `v9_patch.py` puts them into V8 and adds the live price builder, which shares its
  picked trades with the quote form.
- `site-build/wq-v9.js` runs the motion: film, call counter, the scroll scene where three quotes become one sheet, header
  tone, reveals. With reduced motion switched on, the finished states show and nothing moves.
- Footage: free Pexels clips, listed in `site-build/media-v9/CREDITS.md`. `python3 -I site-build/media-v9/make_media_v9.py`
  downloads the sources to /tmp and cuts the films again. Keep every media file under 24 MB; the build checks it.
- The opening line shows once per visit. V8's film files and script stay in `site-build/media/` and `wq-motion.js`, unused.

## Side panel (map of the site)
- Words and order: `website-demo/v9/source/side_panel.py` (`HOME` = stops on the home page, `PAGES`, `LEGAL`). Styles: `side_panel.css`.
  Marking the current section, jumping and the phone drawer: `site-build/wq-nav.js`.
- 1280 px and wider: fixed on the left of every page; on the home page it slides in after the film. Narrower: a drawer opened by the
  menu button, or by the button at the bottom left of the home page that shows the section you're in.
- To add a stop on the home page, add `('Label', '#section-id')` to `HOME` and rebuild. Not on the price form, payments or dashboard.
- Never edit `site/` or `V9.dc.html` by hand: the next rebuild replaces them. If two branches both changed them, merge the sources
  and rebuild instead of merging those files line by line.

## Sign in on the live site
"Sign in" (top bar, side panel, footer) opens a page made by `live_patch.py`, section 1b: the team goes on to `/portal/`; builders are told
online tracking isn't open yet. The demo client dashboard stays out of reach on the live addresses.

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
