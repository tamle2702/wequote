# WeQuote

Private working repository for WeQuote (managed subcontractor quote sourcing for commercial builders, Melbourne).
Backed up from the Claude project files on 15 Dec 2026. From here on, the website is built and updated in this repo.

## What's where

| Folder | Contents |
|---|---|
| `website-demo/` | Website versions V3–V8. **Current: `website-demo/v8/V8.dc.html`** (made from V7.1 by `v8/source/v8_patch.py`). Public site build: `site/` via `python3 -I site-build/build_v8.py` (website + `/portal/` + `/demo/`), see `site-build/README.md`. Older versions, logos and preview images kept for reference. |
| `wequote-system/` | Operations workbook, leads lists, client portal app (PWA + Apps Script), internal dashboard, n8n RFQ workflows, RFQ quote forms. |
| `legal/` | Website legal documents, DRAFT v0.1, not lawyer-reviewed. |
| `briefing/` | Whole-business briefing page. |
| `uploads/` | Files Tam uploaded to the project (images, PDF). |

## Rules for this repo
- Keep it **private**: `wequote-system/leads/` and the workbook hold contact details for real businesses and people.
- Never commit API keys, tokens or passwords. Keys live in Apps Script properties / n8n credentials, not in code.
- Nothing here is live unless stated; see each folder's README for status.
