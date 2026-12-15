# Static site export (Cloudflare Pages)

`site/` is the public website: a plain static copy of the current design (`website-demo/v7-1/V7-1.dc.html`).
Cloudflare Pages should publish **only** `site/` (build command: none, output directory: `site`).

## Rebuild after a website change
```
python3 -I site-build/export_site.py website-demo/v7-1/V7-1.dc.html site
```
No npm or build step needed. The script:
- moves the page's fonts and styles into `<head>`, adds viewport, description, favicon;
- turns the design template into `site/assets/template.js` (parsed in Python, so lists inside `<select>` survive);
- copies the page logic unchanged into `site/assets/logic.js`;
- renders it in the browser with `site/assets/runtime.js` + Preact 10.29.8 (React-compatible, MIT, vendored in `site-build/vendor/`).

## Rules
- Never put leads, contact lists, the operations workbook or any private data in `site/`: everything there is public once Pages is connected.
- Everything in the site is still a DEMO: quote form, payments, log-in and chat have no backend.
