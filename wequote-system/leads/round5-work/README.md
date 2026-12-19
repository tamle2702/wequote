# Round 5 subbie leads (18 Dec 2026)

Goal: at least 50 subcontractors per website trade. Part 1 covers the office-fitout trades.

- `cands*.txt`: `TRADE|domain` candidates found by web search.
- `extract.py cands.txt out.jsonl`: fetches each company's home/contact/about page with curl and records published phone, email, VIC address and title.
- `held.py`: builds held domains/phones from the Operations workbook and rounds 2-4.
- `stat.py`: drops directories, duplicates, no-contact and interstate rows, writes `good.json` and per-trade counts.
- `build5.py`: writes `../WeQuote_New_Leads_Round5_Dec2026.xlsx` (IDs from SUB-0435). Keeps generic emails only (named-person emails dropped).

Rows 2-5 (SUB-0102 to SUB-0717) were loaded into the Operations Google Sheet (B_Subcontractors rows 106-721) on 18 Dec 2026 (part 2, SUB-0718 to SUB-0766, rows 722-770, from build5b.py), and Lists A14:B59 now holds all 55 trade codes.

Part 3 (19 Dec 2026 AEDT): `build5c.py` writes `../WeQuote_New_Leads_Round5c_Dec2026.xlsx`, 324 rows SUB-0767 to SUB-1090, mostly add-on trades (candidates in `cands6-8.txt`). Loaded to B_Subcontractors rows 771-1094; 100 rows were inserted inside the table (formulas and validation copied) so the sheet now runs to row 1104. Next free: SUB-1091 / row 1095.

Part 4 (19 Dec 2026): 126 rows SUB-1091 to SUB-1216 from the BPC building practitioner register (DataVic, Type=Company, Status=Current). `bpc.txt` = 560 register companies whose names match a short trade; `guess.py` tries name-based domains and keeps a site only if its title/text matches the name or shows the register ABN; then `extract.py` + `build5d.py`. ABNs from the register are in column C. Regional VIC/NSW firms dropped. Loaded to sheet rows 1095-1220 (another 120 table rows inserted). Next free: SUB-1217 / row 1221.
