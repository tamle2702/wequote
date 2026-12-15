# Quote form generator

Makes a fill-in quote form (.xlsx) for one trade package.

    python3 -I gen_form.py specs/PLAST.json WQ-2026-0001-PLAST_Quote-Form.xlsx

A spec is JSON with: title, project (label/value rows; keep the first 7 rows in the order
Quote reference, Project, Site, Trade, Job type, Building type, Region, because the Data tab reads them by position),
lines ([zone, item, codes, zone floor area, prefilled qty, unit]) and yn_questions (trade-specific Yes/No terms).
specs.py holds the line-item library per trade (built from the WQ-SAMPLE-0001 job) - copy and edit per job.
The Data tab gives one flat row per priced line for the quote log, levelling and rate benchmarking.

# Importing returned forms

    python3 -I import_quotes.py WeQuote_Operations_A-C.xlsx out.xlsx form1.xlsx SUB-0001 form2.xlsx SUB-0002

Adds one E_Levelling row per quote, sets the matching D_RFQ_Log row to "Quote received" (date and price),
and writes every priced line to E_Rates (created on first run) with the benchmark consent flag. Lines with a qty
but no rate are flagged, and a gap adjustment (average of the other quotes for those lines) is suggested in the
levelling Notes for a person to confirm. Duplicates are skipped. Forms must be saved by Excel/Sheets (cached totals).
Dry run 06/12/2026 on a copy with 3 TEST painters for WQ-SAMPLE-0001-PAINT: all imported, ranking/spread/$ per m2 correct, 0 formula errors.
