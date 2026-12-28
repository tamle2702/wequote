# Builder reports

## Quote levelling report (`levelling_report.py`)

Makes the report Tam sends the builder for one trade package: the quotes side by side (quoted, our gap allowance, adjusted, rank, vs average, scope complete, validity, programme, insurance, flags), the recommendation, the scope we asked for, each quote's exclusions, and the standard disclaimer. A4 landscape PDF plus the HTML it's printed from.

    python3 -I levelling_report.py WeQuote_Operations.xlsx WQ-2026-0002-PAINT out/ --draft

1. Download the Google Sheet as .xlsx (File > Download > Microsoft Excel).
2. Run it with `--draft` and check the PDF. It works out ranks, adjusted prices and flags itself, so it doesn't rely on the sheet's formulas.
3. Mark one quote Recommend = Y on E_Levelling and put the reason in that row's Notes (it becomes the recommendation text). Without one, the report says so in red.
4. Run again without `--draft` and send the PDF with the original quotes attached.

Inputs it reads: C_Packages (scope basis, supply/install, exclusions, docs), C_Jobs (project, site, builder, floor area for $/m²), A_Builders, B_Subcontractors (names, PL expiry for insurance), E_Levelling (the quotes), D_RFQ_Log (invited, declined, no response), Lists (outlier %). Flags: more than the outlier % below or above the average, and insurance expired or unknown.

`sample/` holds a demo made from 3 made-up TEST painters on WQ-SAMPLE-0001-PAINT (`make_sample.py` builds that test copy of the workbook). It is not real data.

Later (W6): n8n runs this automatically when a package reaches Levelling, saves the PDF to the job folder and drafts the email to the builder for Tam to check.
